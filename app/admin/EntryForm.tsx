'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Check, Lock, RotateCcw, Save, Trash2, X } from 'lucide-react';
import StarSpinner from '@/components/ui/StarSpinner';
import type { CollectionSpec, FieldSection, FieldSpec } from '@/lib/admin/collections';
import type { EntryDetail, FieldValue, RefOption } from '@/lib/admin/entries';
import ImagePicker from './ImagePicker';
import VideoPicker from './VideoPicker';
import VideoLinkInput from './VideoLinkInput';
import RichEditor from './RichEditor';
import LocationPicker from './LocationPicker';
import { buildSlug } from '@/lib/admin/slug';

interface EntryFormProps {
    collection: CollectionSpec;
    detail: EntryDetail;
    refOptions: Record<string, RefOption[]>;
}

const inputClass =
    'w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base outline-none focus:border-black bg-white';

function blankValues(collection: CollectionSpec): Record<string, FieldValue> {
    const values: Record<string, FieldValue> = {};
    for (const field of collection.fields) {
        if (
            field.kind === 'images' ||
            field.kind === 'entryRefs' ||
            field.kind === 'stringList' ||
            field.kind === 'tagWords'
        ) {
            values[field.id] = [];
        } else if (field.kind === 'boolean') {
            values[field.id] = false;
        } else if (field.kind === 'location') {
            values[field.id] = null;
        } else {
            values[field.id] = '';
        }
    }
    return values;
}

function isEmpty(value: FieldValue): boolean {
    if (value === null || value === undefined) return true;
    if (typeof value === 'string') return value.trim() === '';
    if (Array.isArray(value)) return value.length === 0;
    return false;
}

function formSections(collection: CollectionSpec): FieldSection[] {
    if (!collection.sections || collection.sections.length === 0) {
        return [{ title: '', fields: collection.fields.map((field) => field.id) }];
    }

    const placed = new Set(collection.sections.flatMap((section) => section.fields));
    const leftover = collection.fields
        .filter((field) => !placed.has(field.id))
        .map((field) => field.id);

    return leftover.length > 0
        ? [...collection.sections, { title: 'Everything else', fields: leftover }]
        : collection.sections;
}

const EntryForm = ({ collection, detail, refOptions }: EntryFormProps) => {
    const [values, setValues] = useState(detail.values);
    const [urls, setUrls] = useState(detail.assetUrls);
    const [busy, setBusy] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [saved, setSaved] = useState(false);
    const [confirmingDelete, setConfirmingDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [missing, setMissing] = useState<string[]>([]);
    const router = useRouter();

    const slugSources = collection.slugFrom ?? (collection.titleField ? [collection.titleField] : []);

    const [slugTouched, setSlugTouched] = useState(() => {
        const existing = typeof detail.values.slug === 'string' ? detail.values.slug : '';
        if (!existing) return false;

        const generated =
            buildSlug(slugSources.map((id) => detail.values[id] as string | undefined)) === existing;
        return !(collection.slugFollowsTitle && generated);
    });
    const autoSlug = buildSlug(slugSources.map((id) => values[id] as string | undefined));
    const effectiveSlug =
        slugTouched && typeof values.slug === 'string' && values.slug ? values.slug : autoSlug;

    const set = (id: string, value: FieldValue) => {
        setSaved(false);
        setMissing((current) => (current.includes(id) ? current.filter((item) => item !== id) : current));
        setValues((current) => {
            const next = { ...current, [id]: value };
            if (!slugTouched && slugSources.includes(id)) {
                next.slug = buildSlug(slugSources.map((source) => next[source] as string | undefined));
            }
            return next;
        });
    };

    const handleDelete = async () => {
        setError('');
        setDeleting(true);

        try {
            const res = await fetch('/api/admin/entry', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ type: collection.type, id: detail.id }),
            });
            const payload = await res.json().catch(() => ({}));

            if (!res.ok) {
                setError(payload.message ?? 'It could not be deleted.');
                setConfirmingDelete(false);
                setDeleting(false);
                return;
            }

            router.push(`/admin/c/${collection.type}`);
            router.refresh();
        } catch {
            setError('No internet connection. Nothing was deleted.');
            setDeleting(false);
        }
    };

    const startFresh = () => {
        setValues(blankValues(collection));
        setSaved(false);
        setError('');
    };

    const handleSave = async () => {
        const empties = collection.fields
            .filter((field) => field.required && field.id !== 'slug' && isEmpty(values[field.id]))
            .map((field) => field.id);

        if (empties.length > 0) {
            const first = collection.fields.find((field) => field.id === empties[0]);
            setMissing(empties);
            setSaved(false);
            setError(
                empties.length === 1
                    ? `Please fill in "${first?.label}" before saving.`
                    : `${empties.length} boxes still need filling in. The first is "${first?.label}".`
            );
            document
                .getElementById(`field-${empties[0]}`)
                ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }

        setMissing([]);
        setSaving(true);
        setError('');

        try {
            const res = await fetch('/api/admin/entry', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    type: collection.type,
                    id: detail.id,
                    values,
                    lockedFields: Object.keys(detail.lockedFields),
                }),
            });

            const payload = await res.json().catch(() => ({}));
            if (!res.ok) {
                setError(payload.message ?? 'That could not be saved.');
                setSaving(false);
                return;
            }

            setSaved(true);
            setSaving(false);

            if (!detail.id && payload.id) {
                router.replace(`/admin/c/${collection.type}/${payload.id}`);
            }
            router.refresh();
        } catch {
            setError('No internet connection. Nothing was saved.');
            setSaving(false);
        }
    };

    const renderField = (field: FieldSpec) => {
        const value = values[field.id];
        const locked = detail.lockedFields[field.id];

        if (field.kind === 'image' || field.kind === 'images') {
            const ids = field.kind === 'images'
                ? (Array.isArray(value) ? (value as string[]) : [])
                : (typeof value === 'string' && value ? [value] : []);

            return (
                <ImagePicker
                    value={ids}
                    urls={urls}
                    multiple={field.kind === 'images'}
                    onChange={(nextIds, nextUrls) => {
                        setUrls(nextUrls);
                        set(field.id, field.kind === 'images' ? nextIds : nextIds[0] ?? '');
                    }}
                    onBusy={setBusy}
                    onError={setError}
                />
            );
        }

        if (field.kind === 'video') {
            const id = typeof value === 'string' ? value : '';
            return (
                <VideoPicker
                    value={id}
                    url={id ? urls[id] : undefined}
                    onChange={(nextId, nextUrl) => {
                        if (nextId && nextUrl) setUrls((current) => ({ ...current, [nextId]: nextUrl }));
                        set(field.id, nextId);
                    }}
                    onBusy={setBusy}
                    onError={setError}
                />
            );
        }

        if (field.kind === 'videoLink') {
            return (
                <VideoLinkInput
                    value={typeof value === 'string' ? value : ''}
                    onChange={(next) => set(field.id, next)}
                    className={inputClass}
                />
            );
        }

        if (field.id === 'slug') {

            if (collection.slugFollowsTitle && !slugTouched) {
                return (
                    <p className="text-sm text-gray-500">
                        {effectiveSlug ? (
                            <>
                                This is made from the name above, so it always matches. The page will
                                be at{' '}
                                <span className="font-medium text-gray-700 break-all">
                                    {collection.slugUrl ?? ''}
                                    {effectiveSlug}
                                </span>
                            </>
                        ) : (
                            <>Fill in the name above and the address appears here.</>
                        )}
                    </p>
                );
            }

            return (
                <>
                    <input
                        type="text"
                        value={typeof value === 'string' ? value : ''}
                        onChange={(event) => {
                            setSlugTouched(event.target.value !== '');
                            set(field.id, event.target.value);
                        }}
                        placeholder={autoSlug}
                        className={inputClass}
                    />
                    <p className="mt-1.5 text-sm text-gray-500">
                        {effectiveSlug ? (
                            <>
                                Address:{' '}
                                <span className="font-medium text-gray-700 break-all">
                                    {collection.slugUrl ?? ''}
                                    {effectiveSlug}
                                </span>
                            </>
                        ) : (
                            <>Fill in the title above and the address appears here.</>
                        )}
                    </p>
                </>
            );
        }

        if (field.kind === 'richtext') {
            if (locked) {
                return (
                    <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm">
                        <p className="flex items-center gap-2 font-medium text-amber-900">
                            <Lock className="w-4 h-4" /> This one can only be changed in Contentful
                        </p>
                        <p className="text-amber-800 mt-1">
                            It has something in it ({locked}) that this editor cannot show, and
                            showing it wrongly would break it. The editor here handles headings,
                            bold, italics, lists, quotes, links, lines and photos. Your changes to
                            everything else on this page still save normally.
                        </p>
                    </div>
                );
            }

            return (
                <RichEditor
                    value={typeof value === 'string' ? value : ''}
                    onChange={(next) => set(field.id, next)}
                    rows={field.id === 'blogContent' ? 18 : 8}
                    assetUrls={urls}
                    onAssetUploaded={(id, url) => setUrls((current) => ({ ...current, [id]: url }))}
                    onError={setError}
                    allowImages={field.allowImages !== false}
                />
            );
        }

        if (field.kind === 'markdown') {
            return (
                <RichEditor
                    value={typeof value === 'string' ? value : ''}
                    onChange={(next) => set(field.id, next)}
                    rows={8}
                    assetUrls={urls}
                    onAssetUploaded={(id, url) => setUrls((current) => ({ ...current, [id]: url }))}
                    onError={setError}
                />
            );
        }

        if (field.kind === 'longtext') {
            return (
                <textarea
                    value={typeof value === 'string' ? value : ''}
                    onChange={(event) => set(field.id, event.target.value)}
                    rows={5}
                    className={inputClass}
                />
            );
        }

        if (field.kind === 'boolean') {
            return (
                <label className="inline-flex items-center gap-3 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={Boolean(value)}
                        onChange={(event) => set(field.id, event.target.checked)}
                        className="w-5 h-5 cursor-pointer"
                    />
                    <span className="text-sm text-gray-600">Yes</span>
                </label>
            );
        }

        if (field.kind === 'stringList') {
            const list = Array.isArray(value) ? (value as string[]) : [];
            return (
                <textarea
                    value={list.join('\n')}
                    onChange={(event) =>
                        set(
                            field.id,
                            event.target.value.split('\n').map((line) => line.trim()).filter(Boolean)
                        )
                    }
                    rows={4}
                    className={inputClass}
                />
            );
        }

        if (field.kind === 'location') {
            const point = (value ?? null) as { lat: number; lon: number } | null;
            return <LocationPicker value={point} onChange={(next) => set(field.id, next)} />;
        }

        if (field.kind === 'entryRef' || field.kind === 'entryRefs') {
            const options = refOptions[field.refType ?? ''] ?? [];

            if (field.kind === 'entryRef') {
                return (
                    <select
                        value={typeof value === 'string' ? value : ''}
                        onChange={(event) => set(field.id, event.target.value)}
                        className={`${inputClass} cursor-pointer`}
                    >
                        <option value="">Not chosen</option>
                        {options.map((option) => (
                            <option key={option.id} value={option.id}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                );
            }

            const selected = Array.isArray(value) ? (value as string[]) : [];
            return (
                <div className="flex flex-col gap-2 rounded-lg border border-gray-300 bg-white p-3 max-h-56 overflow-y-auto">
                    {options.length === 0 && (
                        <p className="text-sm text-gray-500">Nothing to choose from yet.</p>
                    )}
                    {options.map((option) => (
                        <label key={option.id} className="flex items-center gap-3 cursor-pointer text-sm">
                            <input
                                type="checkbox"
                                checked={selected.includes(option.id)}
                                onChange={(event) =>
                                    set(
                                        field.id,
                                        event.target.checked
                                            ? [...selected, option.id]
                                            : selected.filter((id) => id !== option.id)
                                    )
                                }
                                className="w-4 h-4 cursor-pointer"
                            />
                            {option.label}
                        </label>
                    ))}
                </div>
            );
        }

        if (field.kind === 'tagWords') {
            return (
                <TagInput
                    words={Array.isArray(value) ? (value as string[]) : []}
                    onChange={(words) => set(field.id, words)}
                />
            );
        }

        if (field.kind === 'select') {
            const options = field.options ?? [];
            return (
                <select
                    value={typeof value === 'string' ? value : ''}
                    onChange={(event) => set(field.id, event.target.value)}
                    className={`${inputClass} cursor-pointer`}
                >
                    <option value="">Not chosen</option>
                    {options.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            );
        }

        if (field.kind === 'number') {
            return (
                <input
                    type="number"
                    inputMode="decimal"
                    value={typeof value === 'string' ? value : ''}
                    onChange={(event) => set(field.id, event.target.value)}
                    className={inputClass}
                />
            );
        }

        const inputType =
            field.kind === 'date'
                ? 'date'
                : field.kind === 'datetime'
                    ? 'datetime-local'
                    : field.kind === 'email'
                        ? 'email'
                        : field.kind === 'phone'
                            ? 'tel'
                            : field.kind === 'url'
                                ? 'url'
                                : 'text';

        return (
            <input
                type={inputType}
                value={typeof value === 'string' ? value : ''}
                onChange={(event) => set(field.id, event.target.value)}
                className={inputClass}
            />
        );
    };

    const byId = new Map(collection.fields.map((field) => [field.id, field]));

    const renderLabelled = (field: FieldSpec) => {
        const notFilled = missing.includes(field.id);

        return (
            <div key={field.id} id={`field-${field.id}`} className="scroll-mt-24">
                <label className="mb-1 flex flex-wrap items-baseline gap-x-2 font-medium">
                    {field.label}
                    {field.required ? (
                        <span
                            className={`text-xs font-semibold ${
                                notFilled ? 'text-red-600' : 'text-gray-500'
                            }`}
                        >
                            Needed
                        </span>
                    ) : (
                        <span className="text-xs font-normal text-gray-400">Optional</span>
                    )}
                </label>
                {field.hint && <p className="mb-2 text-sm text-gray-500">{field.hint}</p>}
                <div
                    className={
                        notFilled ? 'rounded-xl ring-2 ring-red-400 ring-offset-2 ring-offset-white' : undefined
                    }
                >
                    {renderField(field)}
                </div>
                {notFilled && (
                    <p className="mt-1.5 text-sm font-medium text-red-600">
                        This one is needed before you can save.
                    </p>
                )}
            </div>
        );
    };

    return (
        <div className="flex flex-col gap-6">
            {formSections(collection).map((section, index) => {
                const fields = section.fields
                    .map((id) => byId.get(id))
                    .filter((field): field is FieldSpec => Boolean(field));
                if (fields.length === 0) return null;

                return (
                    <section key={section.title || index} className="flex flex-col gap-5">
                        {section.title && (
                            <div className="border-b border-gray-200 pb-2">
                                <h2 className="font-header text-base font-bold tracking-wide text-[#252638] uppercase">
                                    {section.title}
                                </h2>
                                {section.intro && (
                                    <p className="mt-1 text-sm text-gray-500">{section.intro}</p>
                                )}
                            </div>
                        )}
                        {fields.map(renderLabelled)}
                    </section>
                );
            })}

            <div className="sticky bottom-0 -mx-4 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 bg-gradient-to-t from-white via-white to-white/80 backdrop-blur-sm">
                <div className="rounded-2xl border border-gray-200 bg-white shadow-lg shadow-black/5 p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="flex-1 text-sm min-w-0">
                        {busy && (
                            <p className="flex items-center gap-2 text-gray-600">
                                <span className="h-2 w-2 rounded-full bg-gray-400 animate-pulse" />
                                {busy}
                            </p>
                        )}
                        {error && (
                            <p className="flex items-start gap-2 text-red-600">
                                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                                <span>{error}</span>
                            </p>
                        )}
                        {saved && !error && (
                            <p className="flex items-center gap-2 font-medium text-green-700">
                                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-green-100">
                                    <Check className="w-3.5 h-3.5" />
                                </span>
                                Saved and live on the website
                            </p>
                        )}
                        {!busy && !error && !saved && (
                            <p className="text-gray-500">
                                {detail.id ? 'Change anything, then save.' : 'Fill this in, then save.'}
                            </p>
                        )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        {collection.singleton && detail.id && (
                            <button
                                type="button"
                                onClick={startFresh}
                                disabled={saving || Boolean(busy)}
                                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-semibold text-gray-700 transition-colors hover:border-black disabled:opacity-40 cursor-pointer"
                            >
                                <RotateCcw className="w-4 h-4" />
                                Start a new {collection.singular}
                            </button>
                        )}

                        <button
                            onClick={handleSave}
                            disabled={saving || Boolean(busy)}
                            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#FFBE00] px-6 py-3 text-sm font-bold text-black shadow-sm transition-all hover:bg-[#EDAF00] active:scale-[0.99] disabled:cursor-default disabled:opacity-45 disabled:hover:bg-[#FFBE00] cursor-pointer"
                        >
                            {saving ? (
                                <>
                                    <StarSpinner />
                                    <span>Saving...</span>
                                </>
                            ) : (
                                <>
                                    <Save className="w-4 h-4" />
                                    <span>Save</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {detail.id && (
                <div className="mt-10 border-t border-gray-200 pt-6">
                    {confirmingDelete ? (
                        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
                            <p className="font-semibold text-red-900">
                                Delete this {collection.singular}?
                            </p>
                            <p className="mt-1 text-sm text-red-800">
                                {collection.singleton
                                    ? 'It disappears from the website and cannot be brought back. You can add a new one afterwards.'
                                    : 'It disappears from the website and cannot be brought back. If you only want it off the website for now, close this and use Hide instead.'}
                            </p>

                            <div className="mt-4 flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handleDelete}
                                    disabled={deleting}
                                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
                                >
                                    <Trash2 className="h-4 w-4" />
                                    {deleting ? 'Deleting...' : `Yes, delete it`}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setConfirmingDelete(false)}
                                    disabled={deleting}
                                    className="cursor-pointer rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:border-black disabled:opacity-50"
                                >
                                    Keep it
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3.5">
                            <p className="text-sm text-gray-600">
                                Finished with this {collection.singular}?
                            </p>
                            <button
                                type="button"
                                onClick={() => setConfirmingDelete(true)}
                                className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-red-300 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 transition-colors hover:border-red-500 hover:bg-red-50"
                            >
                                <Trash2 className="h-4 w-4" />
                                Delete
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

const TagInput = ({
    words,
    onChange,
}: {
    words: string[];
    onChange: (words: string[]) => void;
}) => {
    const [draft, setDraft] = useState('');

    const commit = () => {
        const value = draft.trim();
        if (!value) return;
        if (!words.includes(value)) onChange([...words, value]);
        setDraft('');
    };

    return (
        <div className="rounded-lg border border-gray-300 bg-white p-3 flex flex-col gap-3">
            {words.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {words.map((word) => (
                        <span
                            key={word}
                            className="inline-flex items-center gap-1.5 bg-gray-100 rounded-full pl-3 pr-2 py-1 text-sm"
                        >
                            {word}
                            <button
                                type="button"
                                aria-label={`Remove ${word}`}
                                onClick={() => onChange(words.filter((item) => item !== word))}
                                className="p-0.5 rounded-full hover:bg-gray-300 cursor-pointer"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </span>
                    ))}
                </div>
            )}

            <div className="flex gap-2">
                <input
                    type="text"
                    value={draft}
                    placeholder="Type a tag, press Enter"
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ',') {
                            event.preventDefault();
                            commit();
                        }
                    }}
                    className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-base outline-none focus:border-black"
                />
                <button
                    type="button"
                    onClick={commit}
                    disabled={draft.trim() === ''}
                    className="shrink-0 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold hover:border-black cursor-pointer disabled:opacity-40"
                >
                    Add
                </button>
            </div>
        </div>
    );
};

export default EntryForm;
