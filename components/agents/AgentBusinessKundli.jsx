'use client';
// Agent profile → Business Kundli card.
// Add-on active on the admin's account: the agent's latest Kundli (score, main dosha, the 7 grahas) with links to
// the full report and to make a new one. Not active: an "Upgrade Recommended" button.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getAuth } from 'firebase/auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const GRAHA_ORDER = ['SURYA', 'CHANDRA', 'MANGAL', 'BUDHA', 'GURU', 'SHUKRA', 'SHANI'];
const GRAHA_LABEL = { SURYA: 'Surya', CHANDRA: 'Chandra', MANGAL: 'Mangal', BUDHA: 'Budha', GURU: 'Guru', SHUKRA: 'Shukra', SHANI: 'Shani' };
const STRENGTH_STYLE = {
    STRONG: { bar: 'bg-emerald-500', text: 'text-emerald-700', label: 'Strong' },
    MODERATE: { bar: 'bg-blue-500', text: 'text-blue-700', label: 'Moderate' },
    WEAK: { bar: 'bg-amber-500', text: 'text-amber-700', label: 'Weak' },
    CRITICAL: { bar: 'bg-red-500', text: 'text-red-700', label: 'Critical' },
};
const scoreColor = (n) => (n >= 70 ? 'text-emerald-600' : n >= 50 ? 'text-blue-600' : n >= 35 ? 'text-amber-600' : 'text-red-600');
const fmtDate = (v) => {
    const d = new Date(v);
    return isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const Card = ({ children }) => <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">{children}</div>;
const Title = ({ children }) => (
    <div className="mb-4 flex items-center gap-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 3v18M3 12h18" />
            </svg>
        </span>
        <h3 className="text-lg font-bold text-slate-900">Business Kundli</h3>
        {children}
    </div>
);

export default function AgentBusinessKundli({ agentId }) {
    const [state, setState] = useState({ loading: true });

    useEffect(() => {
        let live = true;
        (async () => {
            try {
                const user = getAuth().currentUser;
                if (!user) return;
                const res = await fetch(`${API_URL}/api/kundli/agent/${agentId}`, { headers: { Authorization: `Bearer ${await user.getIdToken()}` } });
                const body = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(body.message || 'Could not load the Business Kundli. Please try again.');
                if (live) setState({ loading: false, ...body });
            } catch (err) {
                if (live) setState({ loading: false, error: err.message && !err.message.includes('fetch') ? err.message : 'Could not load the Business Kundli. Please check your internet and try again.' });
            }
        })();
        return () => { live = false; };
    }, [agentId]);

    const newHref = `/business-kundli?agent=${agentId}`;

    if (state.loading) {
        return (
            <Card>
                <Title />
                <div className="h-20 animate-pulse rounded-xl bg-slate-100" />
            </Card>
        );
    }

    if (state.error) {
        return (
            <Card>
                <Title />
                <p className="text-sm text-red-600">{state.error}</p>
            </Card>
        );
    }

    // Add-on not active on this account.
    if (!state.active) {
        return (
            <Card>
                <Title />
                <div className="flex flex-col gap-4 rounded-xl border border-dashed border-violet-300 bg-violet-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <p className="font-semibold text-slate-900">See this agent&apos;s Business Kundli</p>
                        <p className="mt-1 text-sm text-slate-600">Graha scores, the main weak area and a 90-day repair plan for each agent. Business Kundli is not active on your account yet.</p>
                    </div>
                    <Link href="/profile" className="inline-flex shrink-0 items-center justify-center rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700">
                        Upgrade Recommended
                    </Link>
                </div>
            </Card>
        );
    }

    const r = state.report;

    // Active, but no Kundli made for this agent yet.
    if (!r) {
        return (
            <Card>
                <Title />
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-slate-600">No Business Kundli has been made for {state.agent?.username || 'this agent'} yet. Fill it in with the agent to see their graha scores and repair plan.</p>
                    <Link href={newHref} className="inline-flex shrink-0 items-center justify-center rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700">
                        Create Business Kundli
                    </Link>
                </div>
            </Card>
        );
    }

    const scores = r.graha_scores || {};
    const strengths = r.graha_strengths || {};
    const hasScore = r.overall_score !== null && r.overall_score !== undefined;

    return (
        <Card>
            <Title>
                <span className="ml-auto text-xs text-slate-500">{fmtDate(r.created_at)}{state.total > 1 ? ` · ${state.total} reports` : ''}</span>
            </Title>

            {r.status !== 'generated' && (
                <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    {r.status === 'failed' ? 'The written report could not be made for this Kundli. The scores below are still correct; you can create a new one.' : 'The written report is still being prepared. The scores below are ready.'}
                </p>
            )}

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                <div className="flex items-center gap-4 md:flex-col md:items-start">
                    <div>
                        <div className="text-xs font-medium uppercase tracking-wider text-slate-500">Overall score</div>
                        <div className={`text-4xl font-bold ${hasScore ? scoreColor(r.overall_score) : 'text-slate-400'}`}>{hasScore ? r.overall_score : '—'}<span className="text-base text-slate-400">/100</span></div>
                    </div>
                    {r.primary_dosha && (
                        <div>
                            <div className="text-xs font-medium uppercase tracking-wider text-slate-500">Main weak area</div>
                            <div className="font-semibold text-slate-900">{GRAHA_LABEL[r.primary_dosha] || r.primary_dosha}</div>
                            {r.secondary_doshas?.length > 0 && <div className="text-xs text-slate-500">Also: {r.secondary_doshas.map((d) => GRAHA_LABEL[d] || d).join(', ')}</div>}
                        </div>
                    )}
                </div>

                <div className="space-y-2 md:col-span-2">
                    {GRAHA_ORDER.filter((g) => scores[g] !== undefined).map((g) => {
                        const st = STRENGTH_STYLE[strengths[g]] || STRENGTH_STYLE.MODERATE;
                        const v = Math.max(0, Math.min(100, Number(scores[g]) || 0));
                        return (
                            <div key={g} className="flex items-center gap-3 text-sm">
                                <span className="w-16 shrink-0 font-medium text-slate-700">{GRAHA_LABEL[g]}</span>
                                <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-100">
                                    <div className={`h-full rounded-full ${st.bar}`} style={{ width: `${v}%` }} />
                                </div>
                                <span className="w-8 shrink-0 text-right font-semibold text-slate-900">{v}</span>
                                <span className={`hidden w-16 shrink-0 text-xs sm:inline ${st.text}`}>{st.label}</span>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                <Link href={`/business-kundli/report?id=${r.id}`} className="inline-flex items-center justify-center rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700">
                    View full report
                </Link>
                <Link href={newHref} className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                    Create new Kundli
                </Link>
            </div>
        </Card>
    );
}
