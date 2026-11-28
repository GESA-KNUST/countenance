'use client';
import { AlertCircle, Check } from 'lucide-react';
import { isShortVideoLink, resolveVideo } from '@/lib/video-embed';

interface VideoLinkInputProps {
    value: string;
    onChange: (value: string) => void;
    className: string;
}

const VideoLinkInput = ({ value, onChange, className }: VideoLinkInputProps) => {
    const video = resolveVideo(value);
    const short = isShortVideoLink(value);
    const recognised = video && video.provider !== 'link';

    return (
        <div>
            <input
                type="url"
                inputMode="url"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className={className}
            />
            {value.trim() !== '' && (
                <div className="mt-2">
                    {recognised ? (
                        <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-gray-50 p-3 sm:flex-row sm:items-center">
                            {video.thumbnail ? (
                                <img src={video.thumbnail} alt="" className="h-20 w-36 shrink-0 rounded-lg object-cover" />
                            ) : null}
                            <p className="flex items-center gap-2 text-sm text-green-700">
                                <Check className="h-4 w-4 shrink-0" />
                                {video.label} video found. It will play right on the page.
                            </p>
                        </div>
                    ) : short ? (
                        <p className="flex items-start gap-2 text-sm text-gray-600">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-green-700" />
                            Short link. The website opens it to find the video when it publishes.
                        </p>
                    ) : (
                        <p className="flex items-start gap-2 text-sm text-amber-700">
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                            This link is not from a site we can play inside the page, so it will show as a &quot;Watch the video&quot; button instead.
                        </p>
                    )}
                </div>
            )}
        </div>
    );
};

export default VideoLinkInput;
