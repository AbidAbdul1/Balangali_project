import React, { useState, useEffect } from 'react';
import { ItineraryPlan, TravelDocument, ReminderItem } from '../types/travel';
import {
  saveTripOffline,
  getOfflineTrips,
  removeOfflineTrip,
  flushOfflineSyncQueue,
  OfflineTripRecord,
} from '../utils/offlineStorage';
import { getAuthFetchHeaders, getActiveUserScope } from '../utils/userSession';
import {
  Shield,
  FileText,
  Download,
  Trash2,
  Upload,
  WifiOff,
  Wifi,
  Bell,
  PhoneCall,
  Languages,
  ExternalLink,
  LogOut,
  UserCheck,
  Check,
  Plus,
} from 'lucide-react';

export interface TravelVaultPanelProps {
  itinerary: ItineraryPlan | null;
  destinationCountryHint?: string;
  onLoadOfflineTrip: (trip: ItineraryPlan) => void;
  onNotify: (msg: string) => void;
  currentUser?: { id: string; name: string; email: string; preferences?: any } | null;
  onOpenAuth?: (mode?: 'login' | 'signup') => void;
}

export const TravelVaultPanel: React.FC<TravelVaultPanelProps> = ({
  itinerary,
  destinationCountryHint = 'India',
  onLoadOfflineTrip,
  onNotify,
  currentUser,
  onOpenAuth,
}) => {
  // Auth state
  const [user, setUser] = useState<{ id: string; name: string; email: string } | null>(currentUser || null);
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'reset'>('login');
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [resetTokenInput, setResetTokenInput] = useState('');
  const [googleOAuthEnabled, setGoogleOAuthEnabled] = useState(false);

  // Documents
  const [documents, setDocuments] = useState<TravelDocument[]>([]);
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState<TravelDocument['docType']>('ticket');
  const [docRef, setDocRef] = useState('');
  const [docNotes, setDocNotes] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);

  // Offline & Reminders & Country info
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [offlineTrips, setOfflineTrips] = useState<OfflineTripRecord[]>([]);
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [reminderTitle, setReminderTitle] = useState('');
  const [reminderDate, setReminderDate] = useState('');
  const [countryInfo, setCountryInfo] = useState<any>(null);
  const [countryQuery, setCountryQuery] = useState(destinationCountryHint);

  const loadSessionAndData = async () => {
    let resolvedUserId: string | null = currentUser?.id || null;
    try {
      const fetchOpts: RequestInit = {
        credentials: 'include',
        cache: 'no-store',
        headers: getAuthFetchHeaders(),
      };
      const [meRes, gRes] = await Promise.all([
        fetch('/api/auth/me', fetchOpts),
        fetch('/api/auth/google/status'),
      ]);
      if (gRes.ok) {
        const g = await gRes.json();
        setGoogleOAuthEnabled(Boolean(g.enabled));
      }
      if (meRes.ok) {
        const me = await meRes.json();
        setUser(me.user || null);
        resolvedUserId = me.user?.id || null;
        if (me.user) {
          const docRes = await fetch('/api/documents', fetchOpts);
          if (docRes.ok) {
            const d = await docRes.json();
            setDocuments(d.documents || []);
          }
        } else {
          setDocuments([]);
        }
      }
      const remRes = await fetch('/api/reminders', fetchOpts);
      if (remRes.ok) {
        const r = await remRes.json();
        setReminders(r.reminders || []);
      }
    } catch {
      // Offline mode
    }
    const off = await getOfflineTrips(getActiveUserScope(resolvedUserId));
    setOfflineTrips(off);
  };

  const loadCountryInfo = async (country: string) => {
    try {
      const res = await fetch(`/api/travel-info/country?country=${encodeURIComponent(country)}`);
      if (res.ok) {
        const d = await res.json();
        setCountryInfo(d);
      }
    } catch {
      // ignore offline
    }
  };

  useEffect(() => {
    loadSessionAndData();
    loadCountryInfo(countryQuery);

    const onOnline = async () => {
      setIsOnline(true);
      const synced = await flushOfflineSyncQueue();
      if (synced > 0) onNotify(`Synced ${synced} offline trip update(s) back to server.`);
    };
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authMode === 'reset') {
      if (!resetTokenInput) {
        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: emailInput }),
        });
        const d = await res.json();
        if (d.resetToken) {
          setResetTokenInput(d.resetToken);
          onNotify('Reset token generated. Enter your new password to complete reset.');
        } else {
          onNotify(d.message || 'Check your email for reset instructions.');
        }
      } else {
        const res = await fetch('/api/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: resetTokenInput, newPassword: passwordInput }),
        });
        const d = await res.json();
        if (res.ok) {
          onNotify('Password reset complete! Please sign in.');
          setAuthMode('login');
          setResetTokenInput('');
        } else {
          onNotify(d.error?.message || 'Reset failed.');
        }
      }
      return;
    }

    const endpoint = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: nameInput, email: emailInput, password: passwordInput }),
    });
    const d = await res.json();
    if (res.ok && d.success) {
      setUser(d.user);
      setPasswordInput('');
      onNotify(`Signed in as ${d.user.name}`);
      loadSessionAndData();
    } else {
      onNotify(d.error?.message || 'Authentication failed.');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setDocuments([]);
    onNotify('Signed out.');
  };

  const handleUploadDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim()) return;

    let contentBase64 = '';
    let fileName = '';
    let mimeType = 'text/plain';

    if (docFile) {
      fileName = docFile.name;
      mimeType = docFile.type || 'application/pdf';
      contentBase64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result || '');
          resolve(result.includes(',') ? result.split(',')[1] : result);
        };
        reader.readAsDataURL(docFile);
      });
    }

    const res = await fetch('/api/documents', {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
      headers: getAuthFetchHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        tripId: itinerary?.id,
        title: docTitle.trim(),
        docType,
        referenceNumber: docRef.trim(),
        fileName,
        mimeType,
        contentBase64,
        notes: docNotes.trim(),
      }),
    });
    const d = await res.json();
    if (res.ok && d.success) {
      setDocTitle('');
      setDocRef('');
      setDocNotes('');
      setDocFile(null);
      onNotify(`Saved private document "${d.document.title}".`);
      loadSessionAndData();
    } else {
      onNotify(d.error || 'Could not save document.');
    }
  };

  const handleDownloadOffline = async () => {
    if (!itinerary) return;
    const scope = getActiveUserScope(currentUser?.id || user?.id || null);
    await saveTripOffline(itinerary, {
      ownerScope: scope,
      emergencyContacts: countryInfo?.info?.emergency
        ? `Police: ${countryInfo.info.emergency.police}, Ambulance: ${countryInfo.info.emergency.ambulance}`
        : undefined,
    });
    const off = await getOfflineTrips(scope);
    setOfflineTrips(off);
    onNotify(`Saved "${itinerary.title}" to your private offline vault.`);
  };

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reminderTitle.trim()) return;
    const res = await fetch('/api/reminders', {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
      headers: getAuthFetchHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ tripId: itinerary?.id, title: reminderTitle.trim(), dueDate: reminderDate }),
    });
    if (res.ok) {
      setReminderTitle('');
      setReminderDate('');
      loadSessionAndData();
    }
  };

  return (
    <div className="space-y-8 py-2">
      {/* Editorial Header */}
      <div className="pb-6 border-b border-slate-200 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-800">
            Security &amp; Offline Readiness
          </p>
          <h2 className="font-display text-3xl font-bold text-slate-900 mt-1">
            Travel Vault &amp; Offline Sync
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Store private booking files, offline itineraries in IndexedDB, and emergency numbers for low-signal journeys.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
            isOnline ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-orange-50 text-orange-700 border border-orange-200'
          }`}>
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{isOnline ? 'Online' : 'Offline'}</span>
          </span>

          {itinerary && (
            <button
              type="button"
              onClick={handleDownloadOffline}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold shadow-xs transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Save trip offline</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Account & Documents */}
        <div className="lg:col-span-6 space-y-8">
          {/* Account Authentication */}
          <div className="space-y-4">
            <h3 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
              <Shield className="w-5 h-5 text-[#4F46E5]" />
              <span>Travel Account</span>
            </h3>

            {user ? (
              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-[#4F46E5]" />
                    <span className="font-bold text-slate-900 text-sm">{user.name}</span>
                  </div>
                  <span className="text-xs text-slate-500">{user.email}</span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-slate-300 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {onOpenAuth && (
                  <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3 text-xs">
                    <div>
                      <div className="font-bold text-sm text-slate-900">Unlock Your Private Travel Vault</div>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Sign in with Google or create an account to store boarding passes, hotel confirmations, and emergency contacts.
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => onOpenAuth('signup')}
                        className="py-2.5 px-4 rounded-full bg-[#4F46E5] hover:bg-[#4338CA] text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors shadow-xs"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Sign Up / Sign In with Google</span>
                      </button>
                    </div>
                  </div>
                )}

                <form onSubmit={handleAuthSubmit} className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3 text-xs">
                  <div className="flex items-center gap-4 border-b border-slate-200 pb-2 text-xs">
                  {(['login', 'register', 'reset'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setAuthMode(m)}
                      className={`capitalize pb-1 transition-colors ${
                        authMode === m ? 'font-bold text-[#4F46E5] border-b-2 border-[#4F46E5]' : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      {m === 'reset' ? 'Reset password' : m}
                    </button>
                  ))}
                </div>

                {authMode === 'register' && (
                  <input
                    type="text"
                    required
                    placeholder="Full name"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#4F46E5]"
                  />
                )}

                <input
                  type="email"
                  required
                  placeholder="Email address"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#4F46E5]"
                />

                {authMode !== 'reset' && (
                  <input
                    type="password"
                    required
                    placeholder="Password"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#4F46E5]"
                  />
                )}

                {authMode === 'reset' && resetTokenInput && (
                  <input
                    type="password"
                    required
                    placeholder="New password"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#4F46E5]"
                  />
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full bg-[#4F46E5] hover:bg-[#4338CA] text-white font-semibold transition-colors shadow-xs"
                >
                  {authMode === 'login' ? 'Sign in' : authMode === 'register' ? 'Create account' : resetTokenInput ? 'Update password' : 'Send reset link'}
                </button>
              </form>
              </div>
            )}
          </div>

          {/* Private Documents */}
          <div className="space-y-4">
            <h3 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#4F46E5]" />
              <span>Private Documents</span>
            </h3>

            {user ? (
              <form onSubmit={handleUploadDoc} className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3 text-xs">
                <input
                  type="text"
                  required
                  placeholder="Document title (e.g. Flight Ticket, Passport copy, Hotel Voucher)"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#4F46E5]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value as any)}
                    className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-medium focus:bg-white focus:outline-none focus:border-[#4F46E5]"
                  >
                    <option value="ticket">Ticket / Boarding Pass</option>
                    <option value="hotel">Hotel Confirmation</option>
                    <option value="visa">Visa / Travel Permit</option>
                    <option value="insurance">Travel Insurance</option>
                    <option value="other">Other Note</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Reference / PNR number"
                    value={docRef}
                    onChange={(e) => setDocRef(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#4F46E5]"
                  />
                </div>
                <input
                  type="file"
                  onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-500"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full bg-[#4F46E5] hover:bg-[#4338CA] text-white font-semibold transition-colors inline-flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Save document</span>
                </button>
              </form>
            ) : (
              <p className="text-xs text-slate-600 p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
                Sign in above to securely store and view personal travel documents across devices.
              </p>
            )}

            {documents.length > 0 && (
              <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
                {documents.map((d) => (
                  <div key={d.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-slate-900">{d.title}</span>
                      <span className="text-slate-500 ml-2 font-mono uppercase text-[10px]">{d.docType}</span>
                      {d.referenceNumber && <span className="text-slate-500 ml-2 font-mono">({d.referenceNumber})</span>}
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/documents/${d.id}`, {
                          method: 'DELETE',
                          credentials: 'include',
                          headers: getAuthFetchHeaders(),
                        });
                        loadSessionAndData();
                      }}
                      className="text-slate-400 hover:text-rose-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Reminders, Offline Trips & Country Emergency */}
        <div className="lg:col-span-6 space-y-8">
          {/* Offline Trips in IndexedDB */}
          <div className="space-y-4">
            <h3 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
              <Download className="w-5 h-5 text-[#4F46E5]" />
              <span>Offline Itineraries</span>
            </h3>

            {offlineTrips.length === 0 ? (
              <p className="text-xs text-slate-600 p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
                No offline trips cached yet. Click &ldquo;Save trip offline&rdquo; above to make your active schedule accessible without internet.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
                {offlineTrips.map((rec) => (
                  <div key={rec.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-slate-900">{rec.title}</span>
                      <span className="text-slate-500 ml-2">{rec.days?.length || 0} days</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onLoadOfflineTrip(rec)}
                        className="text-xs font-semibold text-[#4F46E5] hover:underline"
                      >
                        Open offline
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await removeOfflineTrip(rec.id);
                          loadSessionAndData();
                        }}
                        className="text-slate-400 hover:text-rose-600 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Travel Reminders */}
          <div className="space-y-4">
            <h3 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
              <Bell className="w-5 h-5 text-[#4F46E5]" />
              <span>Trip Reminders</span>
            </h3>

            <form onSubmit={handleAddReminder} className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex gap-2 text-xs">
              <input
                type="text"
                required
                placeholder="Reminder (e.g. Check in online, Pack sunscreen)"
                value={reminderTitle}
                onChange={(e) => setReminderTitle(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#4F46E5]"
              />
              <input
                type="date"
                value={reminderDate}
                onChange={(e) => setReminderDate(e.target.value)}
                className="px-2 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:outline-none focus:border-[#4F46E5]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-full bg-[#4F46E5] hover:bg-[#4338CA] text-white font-semibold shadow-xs"
              >
                Add
              </button>
            </form>

            {reminders.length > 0 && (
              <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
                {reminders.map((r) => (
                  <div key={r.id} className="py-2.5 flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/reminders/${r.id}`, {
                          method: 'PATCH',
                          credentials: 'include',
                          headers: getAuthFetchHeaders({ 'Content-Type': 'application/json' }),
                          body: JSON.stringify({ completed: !r.completed }),
                        });
                        loadSessionAndData();
                      }}
                      className="inline-flex items-center gap-2 text-left"
                    >
                      <span className={`w-4 h-4 rounded-full border flex items-center justify-center ${r.completed ? 'bg-[#4F46E5] border-[#4F46E5] text-white' : 'border-slate-300'}`}>
                        {r.completed && <Check className="w-3 h-3" />}
                      </span>
                      <span className={r.completed ? 'line-through text-slate-400' : 'text-slate-900 font-semibold'}>
                        {r.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/reminders/${r.id}`, {
                          method: 'DELETE',
                          credentials: 'include',
                          headers: getAuthFetchHeaders(),
                        });
                        loadSessionAndData();
                      }}
                      className="text-slate-400 hover:text-rose-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Emergency & Country Support Info */}
          {countryInfo?.info && (
            <div className="space-y-4">
              <h3 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
                <PhoneCall className="w-5 h-5 text-[#4F46E5]" />
                <span>Emergency &amp; Support ({countryInfo.info.country})</span>
              </h3>

              <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-0.5">
                    <span className="text-[10px] text-slate-500 font-semibold uppercase">Police</span>
                    <div className="font-bold text-slate-900 text-sm">{countryInfo.info.emergency.police}</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-0.5">
                    <span className="text-[10px] text-slate-500 font-semibold uppercase">Ambulance</span>
                    <div className="font-bold text-slate-900 text-sm">{countryInfo.info.emergency.ambulance}</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-0.5 col-span-2 sm:col-span-1">
                    <span className="text-[10px] text-slate-500 font-semibold uppercase">Universal / Fire</span>
                    <div className="font-bold text-slate-900 text-sm">
                      {countryInfo.info.emergency.universal || countryInfo.info.emergency.fire}
                    </div>
                  </div>
                </div>

                {countryInfo.info.visaPortalUrl && (
                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-900">Official Visa / Entry Portal</span>
                      <p className="text-[11px] text-slate-500">{countryInfo.info.visaNote}</p>
                    </div>
                    <a
                      href={countryInfo.info.visaPortalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-[#4F46E5] font-bold hover:underline"
                    >
                      <span>Open</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TravelVaultPanel;
