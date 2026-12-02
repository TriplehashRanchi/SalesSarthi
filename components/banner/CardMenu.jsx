'use client';

import React, { useState, useRef } from 'react';
import { ActionIcon, Menu } from '@mantine/core';
import {
    IconDotsVertical, IconDownload, IconShare, IconChevronLeft,
    IconBrandWhatsapp, IconBrandInstagram, IconBrandFacebook, IconBrandX, IconBrandYoutube,
} from '@tabler/icons-react';

export const SHARE_PLATFORMS = [
    { key: 'whatsapp', label: 'WhatsApp', Icon: IconBrandWhatsapp, color: '#25D366', url: 'https://web.whatsapp.com/' },
    { key: 'instagram', label: 'Instagram', Icon: IconBrandInstagram, color: '#E1306C', url: 'https://www.instagram.com/' },
    { key: 'facebook', label: 'Facebook', Icon: IconBrandFacebook, color: '#1877F2', url: 'https://www.facebook.com/' },
    { key: 'x', label: 'X', Icon: IconBrandX, color: '#000000', url: 'https://x.com/intent/post?text=' + encodeURIComponent('Created using DG Sarthi') },
    { key: 'youtube', label: 'YouTube', Icon: IconBrandYoutube, color: '#FF0000', url: 'https://studio.youtube.com/' },
];

// Small toast: const [toastNode, showToast] = useToast();
export const useToast = () => {
    const [msg, setMsg] = useState('');
    const timer = useRef(null);
    const show = (m) => {
        setMsg(m);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setMsg(''), 4000);
    };
    const node = msg ? (
        <div className="fixed bottom-6 left-1/2 z-[10000] w-[calc(100%-32px)] max-w-md -translate-x-1/2 rounded-lg bg-gray-900 px-4 py-3 text-center text-sm text-white shadow-lg">
            {msg}
        </div>
    ) : null;
    return [node, show];
};

// Desktop browsers can't attach a file inside another app, so: copy the image (when possible) + open the app.
export const openPlatform = (platform) => window.open(platform.url, '_blank', 'noopener,noreferrer');

export const copyImageToClipboard = async (blob) => {
    try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        return true;
    } catch (e) {
        return false;
    }
};

// 3-dot button -> Download / Share -> WhatsApp, Instagram, Facebook, X, YouTube
const CardMenu = ({ onDownload, onShare, className = '' }) => {
    const [opened, setOpened] = useState(false);
    const [view, setView] = useState('main');

    const close = () => { setOpened(false); setView('main'); };

    return (
        <div className={className} onClick={(e) => e.stopPropagation()}>
            <Menu
                opened={opened}
                onChange={(o) => { setOpened(o); if (!o) setView('main'); }}
                position="bottom-end"
                shadow="md"
                width={200}
                withinPortal
            >
                <Menu.Target>
                    <ActionIcon variant="filled" color="gray" radius="xl" size="md" aria-label="More options" className="bg-white/90 text-gray-700 hover:bg-white">
                        <IconDotsVertical size={18} />
                    </ActionIcon>
                </Menu.Target>
                <Menu.Dropdown>
                    {view === 'main' ? (
                        <>
                            <Menu.Item icon={<IconDownload size={16} />} onClick={() => { close(); onDownload(); }}>
                                Download
                            </Menu.Item>
                            <Menu.Item closeMenuOnClick={false} icon={<IconShare size={16} />} onClick={() => setView('share')}>
                                Share
                            </Menu.Item>
                        </>
                    ) : (
                        <>
                            <Menu.Item closeMenuOnClick={false} icon={<IconChevronLeft size={16} />} onClick={() => setView('main')}>
                                Back
                            </Menu.Item>
                            <Menu.Divider />
                            {SHARE_PLATFORMS.map((pf) => (
                                <Menu.Item key={pf.key} icon={<pf.Icon size={18} color={pf.color} />} onClick={() => { close(); onShare(pf); }}>
                                    {pf.label}
                                </Menu.Item>
                            ))}
                        </>
                    )}
                </Menu.Dropdown>
            </Menu>
        </div>
    );
};

export default CardMenu;
