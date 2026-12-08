import React, { useState, useEffect, useRef } from 'react';
import {
  ExpenseCategory,
  ExpenseItem,
  GroupMember,
  BalanceDebt,
  SettlementRecord,
  ItineraryPlan,
} from '../types/travel';
import {
  Wallet,
  Users,
  Sparkles,
  Plus,
  Trash2,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  RefreshCw,
  Share2,
  MessageCircle,
  Send,
  Smartphone,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Flights',
  'Trains',
  'Buses',
  'Local Transportation',
  'Taxi',
  'Hotels',
  'Food',
  'Attractions',
  'Shopping',
  'Activities',
  'Other',
];

export interface BudgetGroupPanelProps {
  itinerary: ItineraryPlan | null;
  travelersCount: number;
  customBudgetAmount?: number;
  onNotify: (msg: string) => void;
  onJoinSharedTrip?: (trip: ItineraryPlan, tripId: string) => void;
}

const ACTIVE_ROOM_STORAGE_KEY = 'travelmate_active_room_id';

function getOrCreateSessionRoomId(itineraryId?: string): string {
  if (itineraryId && itineraryId !== 'trip-pilot-vijayawada-classic' && itineraryId !== 'itinerary-user') {
    return itineraryId;
  }
  try {
    const saved = localStorage.getItem(ACTIVE_ROOM_STORAGE_KEY);
    if (saved && saved.trim()) return saved.trim();
    const fresh = `room_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(ACTIVE_ROOM_STORAGE_KEY, fresh);
    return fresh;
  } catch {
    return itineraryId || `room_${Date.now().toString(36)}`;
  }
}

function getAuthHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  try {
    const token = localStorage.getItem('travelmate_auth_token');
    if (token) headers['Authorization'] = `Bearer ${token}`;
  } catch {
    // ignore storage access issues
  }
  return headers;
}

export const BudgetGroupPanel: React.FC<BudgetGroupPanelProps> = ({
  itinerary,
  travelersCount,
  customBudgetAmount,
  onNotify,
  onJoinSharedTrip,
}) => {
  const { t, currencySymbol } = useLanguage();
  const [activeTripId, setActiveTripId] = useState<string>(() => getOrCreateSessionRoomId(itinerary?.id));
  const lastMemberSigRef = useRef<string>('');
  const hasAutoJoinedFromUrlRef = useRef<boolean>(false);

  useEffect(() => {
    if (
      itinerary?.id &&
      itinerary.id !== 'trip-pilot-vijayawada-classic' &&
      itinerary.id !== 'itinerary-user' &&
      itinerary.id !== activeTripId
    ) {
      setActiveTripId(itinerary.id);
      try {
        localStorage.setItem(ACTIVE_ROOM_STORAGE_KEY, itinerary.id);
      } catch {}
    }
  }, [itinerary?.id]);

  // Sync itinerary with SQLite trip record so joined companions immediately receive full itinerary details
  useEffect(() => {
    if (itinerary && itinerary.days && itinerary.days.length > 0) {
      fetch(`/api/trips/${encodeURIComponent(activeTripId)}/sync-itinerary`, {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ itinerary }),
      }).catch(() => {});
    }
  }, [activeTripId, itinerary]);

  const durationDays = Math.max(1, itinerary?.days.length || 1);
  const estimatedBudget = customBudgetAmount || itinerary?.totalEstimatedBudgetINR || 4500;

  // Expenses & Balances
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [shareCode, setShareCode] = useState<string | null>(null);
  const [debts, setDebts] = useState<BalanceDebt[]>([]);
  const [settlements, setSettlements] = useState<SettlementRecord[]>([]);
  const [totalSpent, setTotalSpent] = useState<number>(0);
  const [isLoadingAll, setIsLoadingAll] = useState<boolean>(false);

  // Add Expense form
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Food');
  const [expAmount, setExpAmount] = useState('');
  const [expPaidBy, setExpPaidBy] = useState('You');
  const [expSplitType, setExpSplitType] = useState<'equal' | 'custom' | 'percentage'>('equal');
  const [expParticipantsText, setExpParticipantsText] = useState('You');
  const [expCustomValues, setExpCustomValues] = useState<Record<string, string>>({});

  // Group Member invite form (email now optional)
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState<'owner' | 'editor' | 'viewer'>('editor');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinNameInput, setJoinNameInput] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // AI Cost Optimizer
  const [optPriority, setOptPriority] = useState<'lowest-cost' | 'shortest-time' | 'best-comfort' | 'balanced'>('balanced');
  const [optResult, setOptResult] = useState<any>(null);
  const [isOptimizing, setIsOptimizing] = useState(false);

  // Currency Converter
  const [ratesData, setRatesData] = useState<{ rates: Record<string, number>; conversionDate: string; source: string } | null>(null);
  const [targetCurrency, setTargetCurrency] = useState('USD');

  const loadAll = async (targetId: string = activeTripId) => {
    setIsLoadingAll(true);
    try {
      const encodedId = encodeURIComponent(targetId);
      const fetchOpts: RequestInit = {
        credentials: 'include',
        cache: 'no-store',
        headers: getAuthHeaders(),
      };
      const [expRes, memRes, balRes, rateRes] = await Promise.all([
        fetch(`/api/trips/${encodedId}/expenses`, fetchOpts),
        fetch(`/api/trips/${encodedId}/members`, fetchOpts),
        fetch(`/api/trips/${encodedId}/balances`, fetchOpts),
        fetch('/api/currency/rates'),
      ]);
      if (expRes.ok) {
        const d = await expRes.json();
        setExpenses(d.expenses || []);
      }
      if (memRes.ok) {
        const d = await memRes.json();
        const nextMembers: GroupMember[] = d.members || [];
        setMembers(nextMembers);
        setShareCode(d.shareCode || null);
        // Only refresh form defaults when the member roster actually changes so user typing isn't clobbered
        const memberSig = nextMembers.map((m) => `${m.id}:${m.name}`).join('|');
        if (nextMembers.length > 0 && memberSig !== lastMemberSigRef.current) {
          lastMemberSigRef.current = memberSig;
          setExpParticipantsText(nextMembers.map((m) => m.name).join(', '));
          setExpPaidBy((prev) =>
            nextMembers.some((m) => m.name === prev) ? prev : nextMembers[0].name
          );
        }
      }
      if (balRes.ok) {
        const d = await balRes.json();
        setDebts(d.debts || []);
        setSettlements(d.settlements || []);
        setTotalSpent(d.totalExpenditure || 0);
      }
      if (rateRes.ok) {
        const d = await rateRes.json();
        setRatesData({ rates: d.rates, conversionDate: d.conversionDate, source: d.source });
      }
    } catch {
      // offline fallback
    } finally {
      setIsLoadingAll(false);
    }
  };

  useEffect(() => {
    loadAll(activeTripId);
    const interval = setInterval(() => {
      loadAll(activeTripId);
    }, 2500);
    return () => clearInterval(interval);
  }, [activeTripId]);

  // Auto-detect ?room=CODE deep link so shared WhatsApp/Telegram links join effortlessly
  useEffect(() => {
    if (hasAutoJoinedFromUrlRef.current || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam && roomParam.trim().length >= 4) {
      hasAutoJoinedFromUrlRef.current = true;
      const clean = roomParam.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      setJoinCodeInput(clean);
      // Clean URL query param without reload
      try {
        params.delete('room');
        const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}`;
        window.history.replaceState({}, '', nextUrl);
      } catch {}
    }
  }, []);

  const handleCreateFreshRoom = () => {
    const freshId = `room_${Math.random().toString(36).slice(2, 10)}`;
    lastMemberSigRef.current = '';
    try {
      localStorage.setItem(ACTIVE_ROOM_STORAGE_KEY, freshId);
    } catch {}
    setActiveTripId(freshId);
    onNotify('Created a brand-new private Trip Room!');
  };

  const parsedParticipants = expParticipantsText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(expAmount);
    if (!expTitle.trim() || isNaN(amt) || amt <= 0) {
      onNotify('Enter a valid expense title and positive amount.');
      return;
    }

    const participants = parsedParticipants.map((name) => ({
      memberName: name,
      amount: expSplitType === 'custom' ? parseFloat(expCustomValues[name] || '0') : undefined,
      percentage: expSplitType === 'percentage' ? parseFloat(expCustomValues[name] || '0') : undefined,
    }));

    const res = await fetch(`/api/trips/${encodeURIComponent(activeTripId)}/expenses`, {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        title: expTitle.trim(),
        category: expCategory,
        amount: amt,
        currency: 'INR',
        paidByName: expPaidBy.trim() || 'You',
        splitType: expSplitType,
        participants,
      }),
    });

    const data = await res.json();
    if (res.ok && data.success) {
      setExpTitle('');
      setExpAmount('');
      onNotify(`Added expense "${data.expense.title}" (₹${amt.toLocaleString()}).`);
      loadAll();
    } else {
      onNotify(data.error || 'Could not add expense.');
    }
  };

  const handleDeleteExpense = async (expenseId: string) => {
    await fetch(`/api/trips/${encodeURIComponent(activeTripId)}/expenses/${encodeURIComponent(expenseId)}`, {
      method: 'DELETE',
      credentials: 'include',
      cache: 'no-store',
      headers: getAuthHeaders(),
    });
    loadAll();
  };

  const handleSettleDebt = async (debt: BalanceDebt) => {
    const res = await fetch(`/api/trips/${encodeURIComponent(activeTripId)}/settlements`, {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        fromName: debt.from,
        toName: debt.to,
        amount: debt.amount,
        currency: debt.currency,
      }),
    });
    if (res.ok) {
      onNotify(`Recorded settlement: ${debt.from} paid ${debt.to} ₹${debt.amount.toLocaleString()}`);
      loadAll();
    }
  };

  // Name alone is now allowed — email is optional!
  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim()) {
      onNotify('Enter the companion\'s name.');
      return;
    }
    const res = await fetch(`/api/trips/${encodeURIComponent(activeTripId)}/members`, {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        name: memberName.trim(),
        email: memberEmail.trim(),
        role: memberRole,
      }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      setMemberName('');
      setMemberEmail('');
      onNotify(`Added companion ${data.member.name} (${data.member.role}).`);
      loadAll();
    } else {
      onNotify(data.error || 'Could not add companion.');
    }
  };

  // Join group via 6-character Room Code (Ludo style)
  const handleJoinByCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanCode = joinCodeInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!cleanCode) {
      onNotify('Enter the 6-character room code.');
      return;
    }
    setIsJoining(true);
    try {
      const res = await fetch(`/api/trips/join/${encodeURIComponent(cleanCode)}`, {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          name: joinNameInput.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setJoinCodeInput('');
        setJoinNameInput('');
        if (data.tripId) {
          lastMemberSigRef.current = '';
          try {
            localStorage.setItem(ACTIVE_ROOM_STORAGE_KEY, data.tripId);
          } catch {}
          setActiveTripId(data.tripId);
          loadAll(data.tripId);
        }
        if (onJoinSharedTrip && data.trip) {
          onJoinSharedTrip(data.trip, data.tripId);
        }
        onNotify(`Joined trip room: ${data.trip?.title || cleanCode}! You are now synced with your friends.`);
      } else {
        onNotify(data.error || 'Invalid or expired room code. Please check with your trip host.');
      }
    } catch {
      onNotify('Unable to connect to trip room.');
    } finally {
      setIsJoining(false);
    }
  };

  const getRoomShareUrl = () => {
    if (typeof window === 'undefined') return '';
    const code = shareCode || '';
    return code ? `${window.location.origin}/?room=${encodeURIComponent(code)}` : window.location.origin;
  };

  const getShareText = () => {
    const tripTitle = itinerary?.title || 'Trip';
    const code = shareCode || 'TRAVEL';
    const link = getRoomShareUrl();
    return `Join our trip group for "${tripTitle}" on AI-TravelMate!\nRoom Code: ${code}\nDirect Link: ${link}`;
  };

  const handleCopyCode = () => {
    if (!shareCode) return;
    navigator.clipboard.writeText(shareCode);
    setCopiedCode(true);
    onNotify(`Copied room code "${shareCode}" to clipboard.`);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  // Multi-App Share using Web Share API
  const handleShareAllApps = async () => {
    if (!shareCode) return;
    const shareText = getShareText();
    const shareUrl = getRoomShareUrl();
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `Join Trip Room: ${shareCode}`,
          text: shareText,
          url: shareUrl,
        });
        onNotify('Shared trip room code.');
        return;
      } catch (err: any) {
        if (err.name === 'AbortError') return;
      }
    }
    // Fallback: copy formatted text to clipboard
    navigator.clipboard.writeText(shareText);
    onNotify('Room invite link & code copied! Paste into any chat app.');
  };

  const handleRunOptimizer = async () => {
    setIsOptimizing(true);
    try {
      const res = await fetch('/api/budget/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          priority: optPriority,
          tripDurationDays: durationDays,
          travelersCount,
          originalEstimatedCostINR: estimatedBudget,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setOptResult(data);
      }
    } finally {
      setIsOptimizing(false);
    }
  };

  const remainingBudget = estimatedBudget - totalSpent;
  const isOverBudget = remainingBudget < 0;
  const rate = ratesData?.rates?.[targetCurrency] || 0;

  const categoryTotals = EXPENSE_CATEGORIES.map((cat) => ({
    category: cat,
    total: expenses.filter((e) => e.category === cat).reduce((s, e) => s + e.amount, 0),
  })).filter((c) => c.total > 0);

  const shareTextEncoded = encodeURIComponent(getShareText());

  return (
    <div className="space-y-8 py-2">
      {/* Modern Header */}
      <div className="pb-5 border-b border-slate-200 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">
            Group Collaboration &amp; Fair Splits
          </p>
          <h2 className="font-display text-3xl font-extrabold text-slate-900 mt-1 tracking-tight">
            {t('groupAndSplit', 'Group Trip & Split')}
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Generate a Ludo-style Room Code for your companions, share it instantly to any chat app, and balance expenses with zero friction.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadAll(activeTripId)}
          disabled={isLoadingAll}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-600 shadow-xs transition-all shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoadingAll ? 'animate-spin text-indigo-600' : ''}`} />
          <span>Refresh data</span>
        </button>
      </div>

      {/* SECTION 1: LUDO-STYLE ROOM CODE & MULTI-APP SHARE BANNER */}
      <section className="relative overflow-hidden bg-white border border-slate-200/90 rounded-3xl shadow-md shadow-indigo-500/5">
        <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-violet-950 text-white p-6 sm:p-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-xl">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-indigo-200 text-xs font-semibold">
                  <KeyRound className="w-3.5 h-3.5 text-sky-400" />
                  <span>Trip Room Code (Ludo-Style)</span>
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-semibold">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{t('liveConnectedRoom', 'Live Connected Room')} · {members.length} {t('travellersOnline', 'Travellers Online')}</span>
                </div>
              </div>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Invite friends with a unique Room Code
              </h3>
              <p className="text-sm text-indigo-100/80 leading-relaxed">
                No email required. Share this 6-character room code to WhatsApp, Telegram, or any chat app. Friends simply enter the code in their own app to sync instantly.
              </p>
            </div>

            {/* Prominent 6-Character Room Code Display */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              <div className="px-6 py-3.5 rounded-2xl bg-white/10 backdrop-blur-md border-2 border-indigo-400/40 text-center shadow-lg">
                <span className="block text-[10px] font-bold uppercase tracking-widest text-indigo-200">
                  {t('roomCode', 'Room Code')}
                </span>
                <span className="font-mono text-3xl font-extrabold tracking-[0.28em] text-white drop-shadow-xs">
                  {shareCode || '······'}
                </span>
              </div>

              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-500 to-violet-500 hover:from-indigo-400 hover:to-violet-400 text-white text-sm font-bold shadow-lg shadow-indigo-950/40 active:scale-[0.98] transition-all cursor-pointer"
              >
                {copiedCode ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                <span>{copiedCode ? 'Copied!' : t('copyCode', 'Copy Code')}</span>
              </button>

              <button
                type="button"
                onClick={handleCreateFreshRoom}
                title="Create a fresh private room code"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-indigo-100 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>New Room</span>
              </button>
            </div>
          </div>

          {/* Multi-App Share Buttons */}
          <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-indigo-200/80 mr-1">Share code to:</span>

              <button
                type="button"
                onClick={handleShareAllApps}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-indigo-950 text-xs font-bold hover:bg-indigo-50 shadow-xs transition-colors cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5 text-indigo-600" />
                <span>Share to All Apps</span>
              </button>

              <a
                href={`https://wa.me/?text=${shareTextEncoded}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span>WhatsApp</span>
              </a>

              <a
                href={`https://t.me/share/url?url=${encodeURIComponent(typeof window !== 'undefined' ? window.location.href : '')}&text=${shareTextEncoded}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-colors"
              >
                <Send className="w-3.5 h-3.5 text-sky-400" />
                <span>Telegram</span>
              </a>

              <a
                href={`sms:?body=${shareTextEncoded}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-colors"
              >
                <Smartphone className="w-3.5 h-3.5 text-indigo-200" />
                <span>SMS</span>
              </a>
            </div>

            <div className="text-xs text-indigo-200/80">
              Trip ID: <span className="font-mono font-semibold text-white">{activeTripId}</span>
            </div>
          </div>
        </div>

        {/* Join Group via Room Code Form */}
        <div className="bg-slate-50/90 p-5 sm:p-6 border-t border-slate-200">
          <form onSubmit={handleJoinByCode} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <span className="text-xs font-bold text-slate-800 shrink-0">
              Have a {t('roomCode', 'Room Code')}?
            </span>
            <input
              type="text"
              placeholder="e.g. ABC123"
              maxLength={8}
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
              className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-xs font-mono font-bold tracking-widest text-slate-900 placeholder-slate-400 uppercase focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20"
            />
            <input
              type="text"
              placeholder="Your name (optional)"
              value={joinNameInput}
              onChange={(e) => setJoinNameInput(e.target.value)}
              className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 flex-1 max-w-xs"
            />
            <button
              type="submit"
              disabled={isJoining || !joinCodeInput.trim()}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs font-bold shadow-md shadow-indigo-500/20 transition-all disabled:opacity-40 cursor-pointer"
            >
              {isJoining ? 'Joining...' : t('joinGroup', 'Join Group')}
            </button>
          </form>
        </div>
      </section>

      {/* SECTION 2: BUDGET KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-1.5 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Estimated Budget</span>
          <div className="font-display text-2xl font-extrabold text-slate-900">₹{estimatedBudget.toLocaleString()}</div>
          <p className="text-xs text-slate-500">₹{Math.round(estimatedBudget / durationDays).toLocaleString()}/day · ₹{Math.round(estimatedBudget / Math.max(1, travelersCount)).toLocaleString()}/traveller</p>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-1.5 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Actual Recorded Spend</span>
          <div className="font-display text-2xl font-extrabold text-indigo-600">₹{totalSpent.toLocaleString()}</div>
          <p className="text-xs text-slate-500">{expenses.length} recorded expense(s)</p>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-1.5 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Remaining Balance</span>
            {isOverBudget ? <AlertTriangle className="w-4 h-4 text-rose-500" /> : <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
          </div>
          <div className={`font-display text-2xl font-extrabold ${isOverBudget ? 'text-rose-600' : 'text-emerald-600'}`}>
            ₹{remainingBudget.toLocaleString()}
          </div>
          <p className="text-xs text-slate-500">{isOverBudget ? 'Exceeding planned target' : 'Within budget target'}</p>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-1.5 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Currency Convert</span>
            <select
              value={targetCurrency}
              onChange={(e) => setTargetCurrency(e.target.value)}
              className="text-xs bg-indigo-50 border border-indigo-200 rounded-lg px-2 py-0.5 text-indigo-700 font-bold focus:outline-none focus:border-indigo-600"
            >
              {['USD', 'EUR', 'GBP', 'JPY', 'AED', 'SGD', 'THB'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="font-display text-2xl font-extrabold text-slate-900">
            {rate > 0 ? `${(estimatedBudget * rate).toFixed(2)} ${targetCurrency}` : '—'}
          </div>
          <p className="text-[11px] text-slate-500">{ratesData?.conversionDate || 'Live rates'}</p>
        </div>
      </section>

      {/* SECTION 3: AI TRIP COST OPTIMIZER */}
      <section className="bg-white border border-slate-200/90 rounded-3xl p-6 space-y-4 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>AI Trip Cost Optimizer</span>
            </div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Simulate Cost, Time &amp; Comfort Tradeoffs
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'lowest-cost', label: 'Lowest Cost' },
                { id: 'shortest-time', label: 'Fastest' },
                { id: 'best-comfort', label: 'Best Comfort' },
                { id: 'balanced', label: 'Balanced' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setOptPriority(opt.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  optPriority === opt.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 border border-slate-200 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
                }`}
              >
                {opt.label}
              </button>
            ))}

            <button
              type="button"
              onClick={handleRunOptimizer}
              disabled={isOptimizing}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isOptimizing ? 'animate-spin' : ''}`} />
              <span>Optimize</span>
            </button>
          </div>
        </div>

        {optResult && (
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <p className="font-semibold text-slate-900">{optResult.summary}</p>
              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 font-bold border border-emerald-200">
                {optResult.potentialSavingsINR >= 0
                  ? `Est. Savings: ₹${optResult.potentialSavingsINR.toLocaleString()}`
                  : `Delta: +₹${Math.abs(optResult.potentialSavingsINR).toLocaleString()}`}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {optResult.categoryChanges.map((c: any) => (
                <div key={c.category} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <span className="text-slate-500 font-medium">{c.category}</span>
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <span className="line-through text-slate-400 font-normal">₹{c.originalINR}</span>
                    <ArrowRight className="w-3 h-3 text-[#4F46E5]" />
                    <span>₹{c.optimizedINR}</span>
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-slate-500">{optResult.disclaimer}</p>
          </div>
        )}
      </section>

      {/* SECTION 4: TWO COLUMNS — EXPENSE TRACKER & COMPANIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Expense Tracker & Splitter */}
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-4">
            <h3 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
              <Wallet className="w-5 h-5 text-[#4F46E5]" />
              <span>Record &amp; Split Expense</span>
            </h3>

            <form onSubmit={handleAddExpense} className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <input
                type="text"
                placeholder="Title (e.g. Dinner, Train tickets, Hotel)"
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5]"
              />

              <select
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
                className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5]"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              <input
                type="number"
                min="1"
                step="0.01"
                placeholder="Amount (INR)"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5]"
              />

              <input
                type="text"
                placeholder="Paid by (e.g. You, Aarav)"
                value={expPaidBy}
                onChange={(e) => setExpPaidBy(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5]"
              />

              <select
                value={expSplitType}
                onChange={(e) => setExpSplitType(e.target.value as any)}
                className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5]"
              >
                <option value="equal">Split Equally</option>
                <option value="custom">Split Custom Amounts (₹)</option>
                <option value="percentage">Split by Percentage (%)</option>
              </select>

              <input
                type="text"
                placeholder="Companions (comma-separated names)"
                value={expParticipantsText}
                onChange={(e) => setExpParticipantsText(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5]"
              />

              {expSplitType !== 'equal' && parsedParticipants.length > 0 && (
                <div className="sm:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                  {parsedParticipants.map((p) => (
                    <label key={p} className="text-[11px] text-slate-800 flex flex-col gap-1">
                      <span className="font-semibold">{p} ({expSplitType === 'percentage' ? '%' : '₹'})</span>
                      <input
                        type="number"
                        step="0.01"
                        value={expCustomValues[p] || ''}
                        onChange={(e) => setExpCustomValues((prev) => ({ ...prev, [p]: e.target.value }))}
                        className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-300 text-xs text-slate-900 font-semibold focus:bg-white focus:outline-none focus:border-[#4F46E5]"
                      />
                    </label>
                  ))}
                </div>
              )}

              <button
                type="submit"
                className="sm:col-span-2 py-2.5 rounded-full bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold shadow-xs inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add &amp; Split Expense</span>
              </button>
            </form>
          </div>

          {/* Category Badges */}
          {categoryTotals.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {categoryTotals.map((c) => (
                <span key={c.category} className="px-3 py-1 rounded-full bg-white border border-slate-200 text-xs text-slate-800 shadow-xs">
                  {c.category}: <strong>₹{c.total.toLocaleString()}</strong>
                </span>
              ))}
            </div>
          )}

          {/* Expense Log List */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Logged Expenses</h4>
            {expenses.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No expenses recorded for this trip room yet.</p>
            ) : (
              <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
                {expenses.map((exp) => (
                  <div key={exp.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                    <div>
                      <div className="font-semibold text-slate-900">
                        {exp.title} <span className="text-slate-500 font-normal">({exp.category})</span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Paid by <strong className="text-slate-800">{exp.paidByName}</strong> · {exp.splitType} split ({exp.splits.map((s) => `${s.memberName}: ₹${s.amount}`).join(', ')})
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-bold text-slate-900">₹{exp.amount.toLocaleString()}</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(exp.id)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                        aria-label="Delete expense"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Companions & Balances */}
        <div className="lg:col-span-5 space-y-8">
          {/* Companions & Permissions */}
          <div className="space-y-4">
            <h3 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-[#4F46E5]" />
              <span>Trip Companions</span>
            </h3>

            {/* Add Companion without requiring email */}
            <form onSubmit={handleInviteMember} className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Companion name"
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#4F46E5]"
                />
                <input
                  type="email"
                  placeholder="Email (optional)"
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#4F46E5]"
                />
              </div>

              <div className="flex gap-2">
                <select
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value as any)}
                  className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-medium focus:bg-white focus:outline-none focus:border-[#4F46E5]"
                >
                  <option value="editor">Editor (Can log expenses)</option>
                  <option value="viewer">Viewer (Read-only)</option>
                  <option value="owner">Owner</option>
                </select>

                <button
                  type="submit"
                  className="flex-1 py-2 rounded-full bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold shadow-xs transition-colors"
                >
                  Add Companion
                </button>
              </div>
            </form>

            {/* Companion List */}
            {members.length > 0 && (
              <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
                {members.map((m) => {
                  const isHost = m.role === 'owner' || m.id.includes('host');
                  return (
                    <div key={m.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${isHost ? 'bg-[#4F46E5]' : 'bg-emerald-500 animate-pulse'}`} />
                        <div>
                          <span className="font-semibold text-slate-900">{m.name}</span>
                          {m.email && !m.email.endsWith('@room.local') && (
                            <span className="text-slate-500 ml-2">{m.email}</span>
                          )}
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        isHost ? 'bg-[#4F46E5] text-white' : 'bg-slate-100 border border-slate-200 text-slate-700'
                      }`}>
                        {isHost ? 'Host' : m.role}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Balances & Settlement */}
          <div className="space-y-4">
            <h3 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#4F46E5]" />
              <span>Outstanding Balances</span>
            </h3>

            {debts.length === 0 ? (
              <p className="text-xs text-emerald-900 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 font-semibold">
                All group expenses are settled!
              </p>
            ) : (
              <div className="space-y-2">
                {debts.map((d, idx) => (
                  <div key={idx} className="p-3 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-between text-xs">
                    <div>
                      <strong className="text-slate-900">{d.from}</strong> owes <strong className="text-slate-900">{d.to}</strong>{' '}
                      <span className="font-bold text-orange-600">₹{d.amount.toLocaleString()}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSettleDebt(d)}
                      className="px-3 py-1 rounded-full bg-[#4F46E5] hover:bg-[#4338CA] text-white font-semibold text-xs shadow-xs transition-colors"
                    >
                      Settle
                    </button>
                  </div>
                ))}
              </div>
            )}

            {settlements.length > 0 && (
              <div className="pt-2 space-y-1 text-xs text-slate-500">
                <span className="font-bold text-slate-800 block">Recent Settlements:</span>
                {settlements.slice(0, 4).map((s) => (
                  <div key={s.id} className="text-slate-600">
                    ✓ {s.fromName} paid {s.toName} ₹{s.amount.toLocaleString()}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BudgetGroupPanel;
