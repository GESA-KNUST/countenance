'use client';
import { useRef, useState } from 'react';
import { Film, X } from 'lucide-react';

interface VideoPickerProps {
    value: string;
    url: string | undefined;
    onChange: (id: string, url: string | null) => void;
    onBusy: (busy: string) => void;
    onError: (message: string) => void;
}

const MB = 1024 * 1024;
const MAX_BYTES = 300 * MB;

function typeOf(file: File) {
    if (file.type) return file.type;
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (extension === 'mov') return 'video/quicktime';
    if (extension === 'webm') return 'video/webm';
    if (extension === 'm4v') return 'video/x-m4v';
    return 'video/mp4';
}

function stagingName(file: File) {
    const clean = file.name.replace(/[^a-zA-Z0-9.]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase();
    return `video-staging/${clean || 'video.mp4'}`;
}

const VideoPicker = ({ value, url, onChange, onBusy, onError }: VideoPickerProps) => {
    const [progress, setProgress] = useState<number | null>(null);
    const [stage, setStage] = useState<'idle' | 'sending' | 'saving'>('idle');
    const controller = useRef<AbortController | null>(null);

    const cancel = () => controller.current?.abort();

    const upload = async (file: File | undefined) => {
        if (!file) return;
        onError('');

        const contentType = typeOf(file);
        if (!contentType.startsWith('video/')) {
            onError(`"${file.name}" is not a video.`);
            return;
        }
        if (file.size > MAX_BYTES) {
            onError(`"${file.name}" is ${Math.round(file.size / MB)} MB. Videos can be up to ${MAX_BYTES / MB} MB, or paste a video link instead.`);
            return;
        }

        const abort = new AbortController();
        controller.current = abort;
        try {
            setStage('sending');
            setProgress(0);
            onBusy('Uploading the video...');

            const { upload: sendToStaging } = await import('@vercel/blob/client');
            const staged = await sendToStaging(stagingName(file), file, {
                access: 'public',
                handleUploadUrl: '/api/admin/video/stage',
                contentType,
                multipart: file.size > 20 * MB,
                abortSignal: abort.signal,
                onUploadProgress: ({ percentage }) => setProgress(percentage / 100),
            });

            setStage('saving');
            onBusy('Saving the video. Almost there...');
            const saved = await fetch('/api/admin/video', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url: staged.url, fileName: file.name, contentType }),
            });
            const asset = await saved.json().catch(() => ({}));
            if (!saved.ok) throw new Error(asset.message ?? 'The video could not be saved.');

            onChange(asset.id, asset.url);
        } catch (error) {
            const cancelled = abort.signal.aborted || (error as DOMException)?.name === 'AbortError';
            onError(cancelled ? '' : error instanceof Error ? error.message : 'The video could not be uploaded.');
        } finally {
            controller.current = null;
            setStage('idle');
            setProgress(null);
            onBusy('');
        }
    };

    if (value) {
        return (
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                <div className="relative bg-black">
                    {url ? (
                        <video src={url} controls playsInline preload="metadata" className="max-h-80 w-full bg-black object-contain" />
                    ) : (
                        <div className="grid h-40 place-items-center text-sm text-white/60">Video</div>
                    )}
                </div>
                <div className="flex items-center justify-between gap-3 px-3 py-2">
                    <p className="flex items-center gap-2 text-sm text-gray-600">
                        <Film className="h-4 w-4" />
                        Video added
                    </p>
                    <button
                        type="button"
                        onClick={() => onChange('', null)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-black"
                    >
                        <X className="h-4 w-4" />
                        Remove
                    </button>
                </div>
            </div>
        );
    }

    if (stage !== 'idle') {
        const percent = Math.round((progress ?? 0) * 100);
        return (
            <div className="rounded-xl border border-gray-200 bg-white p-4">
                <div className="flex items-center justify-between gap-3 text-sm">
                    <p className="font-medium text-gray-700">
                        {stage === 'saving' ? 'Saving the video...' : `Uploading... ${percent}%`}
                    </p>
                    {stage === 'sending' && (
                        <button type="button" onClick={cancel} className="cursor-pointer rounded-lg px-2.5 py-1 font-medium text-gray-600 hover:bg-gray-100 hover:text-black">
                            Cancel
                        </button>
                    )}
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
                    <div
                        className={`h-full rounded-full bg-[#FFBE00] transition-[width] duration-300 ${stage === 'saving' ? 'w-full animate-pulse' : ''}`}
                        style={stage === 'saving' ? undefined : { width: `${percent}%` }}
                    />
                </div>
                <p className="mt-2 text-xs text-gray-500">Keep this page open until it finishes.</p>
            </div>
        );
    }

    return (
        <label className="flex cursor-pointer items-center gap-4 rounded-xl border-2 border-dashed border-gray-300 p-4 text-gray-500 transition-colors hover:border-black hover:text-black">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gray-100">
                <Film className="h-5 w-5" />
            </span>
            <span>
                <span className="block text-sm font-medium">Choose a video from your device</span>
                <span className="block text-xs text-gray-400">MP4, MOV or WebM, up to 300 MB</span>
            </span>
            <input
                type="file"
                accept="video/mp4,video/quicktime,video/webm,video/x-m4v,.mp4,.mov,.webm,.m4v"
                className="hidden"
                onChange={(event) => {
                    upload(event.target.files?.[0]);
                    event.target.value = '';
                }}
            />
        </label>
    );
};

export default VideoPicker;
