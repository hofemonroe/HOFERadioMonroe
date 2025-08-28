
"use client";

import Link from 'next/link';

// Regex to find URLs in a string
const urlRegex = /(https?:\/\/[^\s]+)/g;

export const LinkifiedText = ({ text }: { text: string }) => {
    if (!text) return null;

    const parts = text.split(urlRegex);

    return (
        <>
            {parts.map((part, index) => {
                if (part.match(urlRegex)) {
                    return (
                        <Link href={part} key={index} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                            {part}
                        </Link>
                    );
                }
                return part;
            })}
        </>
    );
};
