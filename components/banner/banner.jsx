'use client';

import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Button, ActionIcon } from '@mantine/core';
import { IconArrowLeft } from '@tabler/icons-react';
import CardMenu, { useToast, openPlatform, copyImageToClipboard } from './CardMenu';
import { useRouter } from 'next/navigation';
import html2canvas from 'html2canvas';
import { getAuth } from 'firebase/auth';

// 1. Import Capacitor plugins and the platform checker
import { Share } from '@capacitor/share';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';


const MAIN_CATEGORIES = ['Facebook Ads', 'Daily Motivation', 'Concepts', 'Life Insurance', 'Health Insurance', 'Motor Insurance', 'Mutual Fund', 'Greetings'];
// Soft tint per category.
const CATEGORY_TINTS = {
  'Facebook Ads': 'bg-blue-50 border-blue-100 hover:bg-blue-100 hover:border-blue-300',
  'Daily Motivation': 'bg-amber-50 border-amber-100 hover:bg-amber-100 hover:border-amber-300',
  Concepts: 'bg-blue-50 border-blue-100 hover:bg-blue-100 hover:border-blue-300',
  'Life Insurance': 'bg-pink-50 border-pink-100 hover:bg-pink-100 hover:border-pink-300',
  'Health Insurance': 'bg-teal-50 border-teal-100 hover:bg-teal-100 hover:border-teal-300',
  'Motor Insurance': 'bg-orange-50 border-orange-100 hover:bg-orange-100 hover:border-orange-300',
  'Mutual Fund': 'bg-green-50 border-green-100 hover:bg-green-100 hover:border-green-300',
  Greetings: 'bg-rose-50 border-rose-100 hover:bg-rose-100 hover:border-rose-300',
};
const CATEGORY_ICONS = {
  'Facebook Ads': '📢',
  'Daily Motivation': '💡',
  'Concepts': '📚',
  'Life Insurance': '🧬',
  'Health Insurance': '🏥',
  'Motor Insurance': '🚗',
  'Mutual Fund': '💰',
  'Greetings': '🎉',
};

const GREETINGS_SUBCATEGORIES = ['Good Morning', 'Good Night', 'Congratulations', 'Birthday', 'Anniversary', 'Thank You', 'Reminder', 'Special Days', 'Quote', 'Sorry', 'RIP', 'General'];
const GREETINGS_ICONS = {
  'Good Morning': '🌅',
  'Good Night': '🌙',
  'Congratulations': '🎊',
  'Birthday': '🎂',
  'Anniversary': '💞',
  'Thank You': '🙏',
  'Reminder': '⏰',
  'Special Days': '📅',
  'Quote': '📝',
  'Sorry': '😔',
  'RIP': '🕊️',
  'General': '📨',
};

const ProfessionalBannerMaker = () => {
    const router = useRouter();
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    const exportRef = useRef(null);
    const [isMobile, setIsMobile] = useState(false);

   const [profile, setProfile] = useState({
        name: '',
        email: '',
        phone: '',
        avatarUrl: '',
        profession:'',
        website: '',
    });
    const [logoPreview, setLogoPreview] = useState('');
    const [templates, setTemplates] = useState([]);
    const [selectedTemplate, setSelectedTemplate] = useState(null);
    const [category, setCategory] = useState(null);
    const [subcategory, setSubcategory] = useState(null);
    const [exportBlobUrl, setExportBlobUrl] = useState(null);
    // Template used for download/share straight from the list (without opening the preview)
    const [actionTemplate, setActionTemplate] = useState(null);
    const [toastNode, showToast] = useToast();

    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth < 768);
        };

        checkMobile();
        window.addEventListener('resize', checkMobile);

        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    useEffect(() => {
        const loadData = async () => {
            try {
                const auth = getAuth();
                const token = await auth.currentUser.getIdToken();

                const { data: comp } = await axios.get(`${API_URL}/api/admin/me`, {
                    headers: { Authorization: `Bearer ${token}` },
                });

                console.log(comp);

               setProfile({
                    name: comp.name || '',
                    email: comp.email || '', // Or comp.billing_email if that's correct
                    phone: comp.phone || '',
                    avatarUrl: comp.avatar_url || '',
                    profession: comp.profession || 'Financial Advisor',
                    website: comp.website || '',
                });
                if (comp.avatar_url) setLogoPreview(comp.avatar_url);

                console.log(profile);

                const { data: banners } = await axios.get(`${API_URL}/api/banners`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                setTemplates(banners);
            } catch (err) {
                console.error('Error loading data:', err);
            }
        };
        loadData();
    }, []);

   // Helper function to get the banner as a blob
    const getBannerBlob = async () => {
        if (!exportRef.current) return null;

        const exportDiv = exportRef.current;
        // Logic to make div visible for capture (no changes needed here)
        const originalStyle = {
            opacity: exportDiv.style.opacity,
            transform: exportDiv.style.transform,
            position: exportDiv.style.position,
            top: exportDiv.style.top,
            left: exportDiv.style.left,
            zIndex: exportDiv.style.zIndex,
        };
        exportDiv.style.opacity = '1';
        exportDiv.style.transform = 'scale(1)';
        exportDiv.style.position = 'fixed';
        exportDiv.style.top = '-2000px';
        exportDiv.style.left = '0';
        exportDiv.style.zIndex = '9999';
        await new Promise((resolve) => setTimeout(resolve, 100));
        // Make sure the template image and logo are fully loaded before capturing
        await Promise.all(
            Array.from(exportDiv.querySelectorAll('img')).map((img) =>
                img.complete ? Promise.resolve() : new Promise((r) => { img.onload = r; img.onerror = r; })
            )
        );

        const canvas = await html2canvas(exportDiv, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff',
            width: 1080,
            height: 1080,
            scrollX: 0,
            scrollY: 0,
        });

        // Restore original styles
        Object.assign(exportDiv.style, originalStyle);

        return new Promise((resolve) => {
            canvas.toBlob(resolve, 'image/png');
        });
    };


    // 2. UPDATED handleExport function
    const handleExport = async (providedBlob) => {
        try {
            const blob = providedBlob instanceof Blob ? providedBlob : await getBannerBlob();
            if (!blob) return;

            // If on a native platform (iOS/Android), save to the device's filesystem.
            if (Capacitor.isNativePlatform()) {
                // Convert blob to base64
                const reader = new FileReader();
                reader.readAsDataURL(blob);
                reader.onloadend = async () => {
                    const base64data = reader.result;
                    try {
                        await Filesystem.writeFile({
                            path: `banner-${Date.now()}.png`,
                            data: base64data,
                            directory: Directory.Documents, // Or Directory.Photos for auto-gallery save
                        });
                        alert('Banner saved to your Documents folder!');
                    } catch (e) {
                        console.error('Unable to save file', e);
                        alert('Error: Could not save banner.');
                    }
                };
            } else {
                // Keep original desktop browser functionality
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = 'professional-banner.png';
                link.click();
                URL.revokeObjectURL(url); // Clean up
            }
        } catch (error) {
            console.error('Export failed:', error);
            alert('An error occurred during export.');
        }
    };

    // 3. UPDATED handleMobileShare function (renamed to handleShare for clarity)
const blobToBase64 = (blob) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onloadend = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(blob);
  });

const handleShare = async (providedBlob) => {
  try {
    const blob = providedBlob instanceof Blob ? providedBlob : await getBannerBlob();
    if (!blob) return;

    if (Capacitor.isNativePlatform()) {
      // 1) Convert to base64 (strip the data URL header)
      const dataUrl = await blobToBase64(blob);               // "data:image/png;base64,...."
      const base64 = dataUrl.split(',')[1];

      // 2) Write to Cache (Android’s share allows Cache by default)
      const fileName = `banner-${Date.now()}.png`;
      await Filesystem.writeFile({
        path: fileName,
        data: base64,
        directory: Directory.Cache,
      });

      // 3) Get a shareable URI (content:// on Android, file:// on iOS)
      const { uri } = await Filesystem.getUri({
        directory: Directory.Cache,
        path: fileName,
      });

      // 4) Share the file (files[] is supported on iOS/Android)
      await Share.share({
        text: 'Created using DG Sarthi Banner Maker',
        files: [uri],                 // ← real attachment
        dialogTitle: 'Share your banner', // Android only
      });

      // Optional: clean up
      // await Filesystem.deleteFile({ path: fileName, directory: Directory.Cache });
      return;
    }

    // Web fallback (Web Share Level 2)
    if (navigator.share) {
      const file = new File([blob], 'banner.png', { type: 'image/png' });
      await navigator.share({
        title: 'Share your banner',
        text: 'Created using DG Sarthi Banner Maker',
        files: [file],
      });
      return;
    }

    alert('Sharing is not supported on this device/browser.');
  } catch (error) {
    console.error('Share failed:', error);
    if (error?.name !== 'AbortError') alert('An error occurred while trying to share.');
  }
};

    // --- 3-dot card menu actions (Download / Share) ---
    const prepareBlob = async (tpl) => {
        setActionTemplate(tpl);
        await new Promise((resolve) => setTimeout(resolve, 150));
        return getBannerBlob();
    };

    const handleCardDownload = async (tpl) => {
        const blob = await prepareBlob(tpl);
        if (!blob) return showToast('Banner is not ready yet. Please try again.');
        await handleExport(blob);
    };

    const handleCardShare = async (tpl, platform) => {
        const blob = await prepareBlob(tpl);
        if (!blob) return showToast('Banner is not ready yet. Please try again.');

        // Phones / tablets: open the device share sheet with the banner image
        const file = new File([blob], 'banner.png', { type: 'image/png' });
        if (Capacitor.isNativePlatform() || (isMobile && navigator.canShare?.({ files: [file] }))) {
            return handleShare(blob);
        }

        // Desktop: save the banner, copy it for pasting, then open the chosen app
        await handleExport(blob);
        const copied = await copyImageToClipboard(blob);
        openPlatform(platform);
        showToast(
            copied
                ? `Banner saved and copied. Paste it in ${platform.label} to share.`
                : `Banner saved. Upload it in ${platform.label} to share.`
        );
    };

    const renderExportDiv = (tpl) => (
        <div
            ref={exportRef}
            className="absolute -top-[2000px] left-0 w-[1080px] h-[1080px] bg-white rounded-lg overflow-hidden shadow-lg pointer-events-none opacity-0"
            style={{ transform: 'scale(0.1)', transformOrigin: 'top left' }}
        >
            <img src={tpl.url} alt="Selected Template" className="absolute w-full h-full object-cover" />
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-r from-black/90 to-black/70 text-white p-6 flex items-center space-x-6">
                <div className="w-24 h-24 bg-white rounded-lg flex items-center justify-center overflow-hidden">
                    {logoPreview && <img src={logoPreview} alt="Logo" className="w-full h-full object-contain" />}
                </div>
                <div className="flex-grow">
                    <h2 className="text-4xl -mt-6 font-bold">{profile.name}</h2>
                    <p className="text-2xl mt-2">{profile.profession}</p>
                </div>
                <div className="text-right text-2xl -mt-6 space-y-1">
                    <p>{profile.email}</p>
                    {profile.phone && <p>{profile.phone}</p>}
                    {profile.website && <p>{profile.website}</p>}
                </div>
            </div>
        </div>
    );

    const filteredTemplates = templates.filter((t) => {
        if (category === 'Greetings') {
            return t.category === 'Greetings' && (!subcategory || t.subcategory === subcategory);
        }
        return t.category === category;
    });

    // 1️⃣ Show Main Category Selection
    if (!category && !selectedTemplate) {
        return (
            <div className="container mx-auto p-4 sm:p-6">
                <div className="mb-5 flex items-center gap-2 sm:mb-8">
                    <ActionIcon className="md:hidden" variant="subtle" color="dark" onClick={() => router.back()} aria-label="Back">
                        <IconArrowLeft size={22} />
                    </ActionIcon>
                    <div className="flex-1">
                        <h2 className="text-xl font-bold sm:text-2xl">Choose a Category</h2>
                        <p className="text-sm text-gray-500">Pick a type to create your banner</p>
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 md:grid-cols-4">
                {MAIN_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategory(cat)}
                    className={`flex min-h-[116px] flex-col items-center justify-center gap-2 cursor-pointer rounded-2xl border p-4 text-center text-sm font-semibold shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 active:translate-y-0 active:scale-95 sm:min-h-[140px] sm:p-6 ${CATEGORY_TINTS[cat] || 'bg-gray-50 border-gray-200'}`}
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-2xl sm:h-14 sm:w-14 sm:text-3xl">{CATEGORY_ICONS[cat]}</div>
                    <span className="text-center">{cat}</span>
                  </button>
                ))}
                </div>
            </div>
        );
    }

    // 2️⃣ Show Greetings Subcategories
    if (category === 'Greetings' && !subcategory && !selectedTemplate) {
        return (
            <div className="container mx-auto p-4 sm:p-6">
                <div className="flex justify-between items-center mb-4">
                    <Button onClick={() => setCategory(null)} variant="light" size={isMobile ? 'sm' : 'md'}>
                        ← Back
                    </Button>
                    <h2 className="text-lg sm:text-xl font-bold">Select a Subcategory</h2>
                    <div />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                {GREETINGS_SUBCATEGORIES.map((subcat) => (
                  <button
                    key={subcat}
                    onClick={() => setSubcategory(subcat)}
                    className="bg-white p-4 sm:p-6 shadow rounded text-center hover:bg-gray-100 text-xs sm:text-sm font-medium min-h-[80px] sm:min-h-[100px] flex flex-col items-center justify-center"
                  >
                    <div className="text-2xl sm:text-3xl mb-1">{GREETINGS_ICONS[subcat]}</div>
                    <span className="text-center">{subcat}</span>
                  </button>
                ))}
                </div>
            </div>
        );
    }

    // 3️⃣ Show Banner Selection
    if (!selectedTemplate) {
        return (
            <div className="container mx-auto p-4 sm:p-6">
                <div className="flex justify-between items-center mb-4 sm:mb-6">
                    <Button
                        onClick={() => {
                            if (subcategory) setSubcategory(null);
                            else setCategory(null);
                        }}
                        variant="light"
                        size={isMobile ? 'sm' : 'md'}
                    >
                        ← Back
                    </Button>
                    <h2 className="text-lg sm:text-xl font-bold">{subcategory || category}</h2>
                    <div />
                </div>
                {filteredTemplates.length === 0 ? (
                    <p className="text-center text-gray-500">No banners found.</p>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
                        {filteredTemplates.map((tpl) => (
                            <div key={tpl.id} className="cursor-pointer group transform transition-all hover:scale-105">
                                <div className="aspect-square relative overflow-hidden rounded-lg shadow-md hover:shadow-xl" onClick={() => setSelectedTemplate(tpl)}>
                                    <img src={tpl.url} alt={`Template ${tpl.id}`} className="w-full h-full object-cover" />

                                    {(tpl.title || tpl.description) && (
                                        <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-xs px-2 py-1">
                                            <div className="truncate">{tpl.title || tpl.description}</div>
                                        </div>
                                    )}

                                    {/* Hover Overlay - Hidden on mobile, visible on desktop */}
                                    <div className="absolute inset-0 bg-black bg-opacity-20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center hidden sm:flex">
                                        <Button className="bg-white text-black hover:bg-gray-100" size="sm">
                                            Use Template
                                        </Button>
                                    </div>

                                    {/* 3-dot menu: Download / Share (all screen sizes) */}
                                    <CardMenu
                                        className="absolute top-2 right-2"
                                        onDownload={() => handleCardDownload(tpl)}
                                        onShare={(pf) => handleCardShare(tpl, pf)}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                )}
                <div className="relative">{actionTemplate && renderExportDiv(actionTemplate)}</div>
                {toastNode}
            </div>
        );
    }

    // 4️⃣ Banner Preview + Export
    return (
        <div className="container mx-auto p-4 sm:p-6">
            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row justify-end mb-4 gap-2 sm:gap-0">
                <Button onClick={() => setSelectedTemplate(null)} className="mr-0 sm:mr-4 bg-gray-100 text-gray-700 hover:bg-gray-200" size={isMobile ? 'sm' : 'md'}>
                    ← Back to Templates
                </Button>
                <div className="flex gap-2">
                    <Button
                        onClick={handleExport}
                        className="bg-gradient-to-r from-blue-500 via-indigo-600 to-purple-700 text-white hover:from-blue-600 hover:via-indigo-700 hover:to-purple-800 flex-1 sm:flex-none"
                        size={isMobile ? 'sm' : 'md'}
                    >
                        Export Banner
                    </Button>
                    <Button onClick={handleShare} className="bg-green-600 text-white hover:bg-green-700 flex-1 sm:flex-none" size={isMobile ? 'sm' : 'md'}>
                        Share via WhatsApp
                    </Button>
                </div>
            </div>

            {/* Banner Preview Container */}
            <div className="flex justify-center">
                <div className="relative w-full max-w-[500px] sm:max-w-[600px] lg:max-w-[800px] xl:max-w-[1080px]">
                    {renderExportDiv(selectedTemplate)}

                    {/* Visible responsive preview */}
                    <div className="relative w-full aspect-square bg-white rounded-lg overflow-hidden shadow-lg">
                        <img src={selectedTemplate.url} alt="Selected Template" className="absolute w-full h-full object-cover" />

                        {/* Responsive overlay */}
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-r from-black/70 to-black/40 text-white p-3 sm:p-4 lg:p-6">
                            <div className="flex items-center space-x-3 sm:space-x-4 lg:space-x-6">
                                {/* Logo */}
                                <div className="w-8 h-8 sm:w-16 sm:h-16 lg:w-20 lg:h-20 xl:w-24 xl:h-24 bg-white rounded-lg flex items-center justify-center overflow-hidden flex-shrink-0">
                                    {logoPreview && <img src={logoPreview} alt="Logo" className="w-full h-full object-contain" />}
                                </div>

                                {/* Company Info */}
                                <div className="flex flex-col justify-center flex-grow min-w-[0]">
                                    <h2 className="text-[10px] sm:text-base lg:text-3xl font-semibold leading-tight whitespace-normal">{profile.name}</h2>
                                    {/* <p className="text-[8px] sm:text-xs lg:text-sm leading-tight">GST: {company.gst}</p>*/}
                                     <p className="text-[8px] sm:text-xs lg:text-xl leading-tight">{profile.profession}</p> 
                                </div>

                                {/* Contact Info */}
                                <div className="flex flex-col items-end text-[8px] sm:text-xs lg:text-xl leading-tight flex-shrink-0">
                                    {profile.email && <p className="truncate max-w-[150px] sm:max-w-none">{profile.email}</p>}
                                    {profile.phone && <p>{profile.phone}</p>}
                                    {/* {company.phone2 && <p>{company.phone2}</p>} */}
                                    {profile.website && <p className="truncate max-w-[150px] sm:max-w-none">{profile.website}</p>}
                                </div>
                            </div>

                            {/* Mobile contact info below */}
                            {/* <div className="mt-2 text-xs space-y-1 sm:hidden">
                <p className="truncate">{company.contactEmail}</p>
                <div className="flex justify-between">
                  <span>{company.phone1}</span>
                  {company.phone2 && <span>{company.phone2}</span>}
                </div>
                {company.website && <p className="truncate">{company.website}</p>}
              </div> */}
                        </div>
                    </div>
                </div>
            </div>
            {toastNode}
        </div>
    );
};

export default ProfessionalBannerMaker;
