import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { 
  Heart, 
  Sparkles, 
  KeyRound, 
  ArrowLeft, 
  Home, 
  LogOut, 
  Trash2, 
  Copy, 
  Check, 
  PlusCircle, 
  Users, 
  Radio, 
  Share2, 
  ArrowRight
} from 'lucide-react';
import confetti from 'canvas-confetti';

export type OnboardingTab = 'rooms' | 'create' | 'join' | 'waiting';

export const OnboardingPage: React.FC = () => {
  const { 
    createCoupleRoom, 
    joinCoupleRoom, 
    user, 
    partner,
    couple, 
    userRooms, 
    fetchUserRooms, 
    switchCoupleRoom, 
    deleteCoupleRoom, 
    logout, 
    setCurrentView, 
    loginDemo 
  } = useAuth();

  const { success, error } = useToast();

  const [tab, setTab] = useState<OnboardingTab>(() => {
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search);
      const hash = window.location.hash;
      const hashParams = hash.includes('?') ? new URLSearchParams(hash.split('?')[1]) : null;
      const t = searchParams.get('tab') || hashParams?.get('tab');
      if (t === 'create' || t === 'join' || t === 'waiting' || t === 'rooms') {
        return t as OnboardingTab;
      }
      if (searchParams.get('code') || hashParams?.get('code')) {
        return 'join';
      }
    }
    if (couple?.status === 'pending') {
      return 'waiting';
    }
    return 'create';
  });

  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [roomToDelete, setRoomToDelete] = useState<string | null>(null);

  // Create Room State
  const [coupleName, setCoupleName] = useState(user?.name ? `Ruang ${user.name}` : 'Ruang Kita');
  const [relationshipDate, setRelationshipDate] = useState(new Date().toISOString().split('T')[0]);
  const [roomCity, setRoomCity] = useState('');
  const [nextMeetDate, setNextMeetDate] = useState('');

  // Join Room State
  const [inviteCode, setInviteCode] = useState('');
  const [joinCity, setJoinCity] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Load user rooms on mount
  useEffect(() => {
    fetchUserRooms().then((rooms) => {
      const searchParams = new URLSearchParams(window.location.search);
      const hash = window.location.hash;
      const hashParams = hash.includes('?') ? new URLSearchParams(hash.split('?')[1]) : null;
      const hasExplicitTab = searchParams.get('tab') || hashParams?.get('tab') || searchParams.get('code') || hashParams?.get('code');

      if (!hasExplicitTab) {
        if (couple?.status === 'pending') {
          setTab('waiting');
        } else if (rooms.length > 0) {
          setTab('rooms');
        } else {
          setTab('create');
        }
      }
    });
  }, [fetchUserRooms, couple?.status]);

  // Read URL query params on boot
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search);
      const hash = window.location.hash;
      const hashParams = hash.includes('?') ? new URLSearchParams(hash.split('?')[1]) : null;
      
      const inviteFromUrl = searchParams.get('invite') || searchParams.get('code') || hashParams?.get('invite') || hashParams?.get('code');
      const tabFromUrl = searchParams.get('tab') || hashParams?.get('tab');
      
      if (inviteFromUrl) {
        setTab('join');
        setInviteCode(inviteFromUrl.trim().toUpperCase());
      } else if (tabFromUrl === 'create' || tabFromUrl === 'join' || tabFromUrl === 'waiting' || tabFromUrl === 'rooms') {
        setTab(tabFromUrl as OnboardingTab);
      }
    }
  }, []);

  // Real-time listener when on 'waiting' tab
  useEffect(() => {
    if (tab === 'waiting' && couple?.status === 'active' && partner) {
      confetti({ particleCount: 80, spread: 90 });
      success(`Pasanganmu (${partner.name}) telah bergabung! Selamat datang di rumah kalian 🤍`);
      setTimeout(() => {
        setCurrentView('home');
      }, 1200);
    }
  }, [tab, couple?.status, partner, setCurrentView, success]);

  const handleCopy = (code: string) => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    success(`Kode ${code} berhasil disalin ke clipboard! 📋`);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleShareWhatsApp = (code: string) => {
    if (!code) return;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const shareUrl = `${origin}/#onboarding?tab=join&code=${code}`;
    const text = encodeURIComponent(
      `Halo sayang! Ayo gabung ke ruang berdua kita di USFRAME 🤍\n\nMasukkan kode undangan: *${code}*\natau buka link ini:\n${shareUrl}`
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  const handleBack = () => {
    if (couple) {
      setCurrentView('home');
    } else {
      setCurrentView('landing');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const room = await createCoupleRoom({
        coupleName: coupleName.trim() || `Ruang ${user?.name || 'Kita'}`,
        relationshipStartDate: relationshipDate,
        nextMeetDate: nextMeetDate || undefined,
        city: roomCity.trim() || undefined,
        userCity: roomCity.trim() || undefined
      });

      confetti({ particleCount: 60, spread: 70 });
      success(`Ruangan berhasil dibuat! Kode undanganmu: ${room.invite_code} 🤍`);
      await fetchUserRooms();
      setTab('waiting');
    } catch (err: any) {
      error(err.message || 'Gagal membuat ruangan.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;

    setIsLoading(true);
    try {
      await joinCoupleRoom(inviteCode.trim().toUpperCase(), joinCity);
      confetti({ particleCount: 70, spread: 80 });
      success('Berhasil bergabung ke ruangan pasangan! 🤍');
      await fetchUserRooms();
      setCurrentView('home');
    } catch (err: any) {
      error(err.message || 'Kode undangan tidak valid.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSwitchRoom = async (roomId: string) => {
    try {
      await switchCoupleRoom(roomId);
      success('Berhasil beralih ke ruangan! 🤍');
    } catch (err: any) {
      error(err.message || 'Gagal beralih ruangan.');
    }
  };

  const handleDeleteRoom = async (roomId: string) => {
    setIsDeleting(roomId);
    try {
      await deleteCoupleRoom(roomId);
      success('Ruangan berhasil dihapus.');
      setRoomToDelete(null);
    } catch (err: any) {
      error(err.message || 'Gagal menghapus ruangan.');
    } finally {
      setIsDeleting(null);
    }
  };

  const currentInviteCode = couple?.invite_code || '';

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center items-center p-4 sm:p-6 grain-overlay relative">
      <div className="w-full max-w-xl flex items-center justify-between mb-4">
        <button
          onClick={handleBack}
          className="text-xs text-foreground-muted hover:text-foreground flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface border border-border shadow-xs transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{couple ? 'Ke Beranda' : 'Ke Beranda Awal'}</span>
        </button>

        <div className="flex items-center gap-2">
          {couple && (
            <button
              onClick={() => setCurrentView('home')}
              className="text-xs text-terracotta-600 dark:text-terracotta-400 hover:text-terracotta-700 flex items-center gap-1 px-3 py-2 rounded-xl bg-terracotta-50/60 dark:bg-terracotta-950/40 border border-terracotta-200 dark:border-terracotta-800 shadow-xs transition-colors cursor-pointer font-medium"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Buka Ruang Kita</span>
            </button>
          )}
          {user && (
            <button onClick={logout} className="text-xs text-foreground-muted hover:text-rose-600 flex items-center gap-1 px-3 py-2 rounded-xl bg-surface border border-border transition-colors cursor-pointer">
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="w-full max-w-xl bg-surface border border-border rounded-3xl p-6 sm:p-8 shadow-elevated space-y-5 sm:space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-terracotta-50 dark:bg-terracotta-950 text-terracotta-500 flex items-center justify-center mx-auto shadow-sm">
            <Heart className="w-6 h-6 fill-current animate-pulse-subtle" />
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-foreground tracking-tight">
            Ruang Hubungan Berdua
          </h2>
          <p className="text-xs sm:text-sm text-foreground-muted">
            Halo <strong className="text-foreground">{user?.name || 'kamu'}</strong>! Hubungkan akunmu dengan pasangan agar ruang digital berdua kalian aktif.
          </p>
        </div>

        <div className="flex p-1 bg-surface-subtle border border-border rounded-2xl gap-1">
          {userRooms.length > 0 && (
            <button
              type="button"
              onClick={() => setTab('rooms')}
              className={`flex-1 py-2 text-xs font-medium rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                tab === 'rooms' ? 'bg-surface text-foreground shadow-xs font-semibold' : 'text-foreground-muted hover:text-foreground'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Ruangan ({userRooms.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setTab('create')}
            className={`flex-1 py-2 text-xs font-medium rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              tab === 'create' ? 'bg-surface text-foreground shadow-xs font-semibold' : 'text-foreground-muted hover:text-foreground'
            }`}
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Buat Ruang</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('join')}
            className={`flex-1 py-2 text-xs font-medium rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              tab === 'join' ? 'bg-surface text-foreground shadow-xs font-semibold' : 'text-foreground-muted hover:text-foreground'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Gabung Kode</span>
          </button>
          {couple?.invite_code && (
            <button
              type="button"
              onClick={() => setTab('waiting')}
              className={`flex-1 py-2 text-xs font-medium rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                tab === 'waiting' ? 'bg-terracotta-500 text-white shadow-xs font-semibold' : 'text-terracotta-600 dark:text-terracotta-400 hover:text-foreground'
              }`}
            >
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              <span>Menunggu</span>
            </button>
          )}
        </div>

        {tab === 'waiting' && (
          <div className="text-center space-y-6 py-2 animate-fade-in">
            <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-terracotta-500/10 animate-ping" />
              <div className="absolute inset-2 rounded-full bg-terracotta-500/20 animate-pulse" />
              <div className="relative w-20 h-20 rounded-full bg-terracotta-500 text-white flex items-center justify-center shadow-elevated">
                <Radio className="w-10 h-10 animate-pulse" />
              </div>
            </div>
            <div className="space-y-1.5">
              <h3 className="font-serif text-xl sm:text-2xl font-semibold text-foreground">
                Menunggu Pasangan Bergabung...
              </h3>
              <p className="text-xs sm:text-sm text-foreground-muted max-w-md mx-auto leading-relaxed">
                Bagikan kode unik di bawah ini ke pasanganmu. Begitu dia memasukkan kode ini di ponsel/layarnya, ruangan ini otomatis aktif berdua!
              </p>
            </div>
            <div className="p-6 rounded-3xl bg-surface-subtle border-2 border-dashed border-terracotta-300 dark:border-terracotta-700/60 max-w-sm mx-auto space-y-3 shadow-inner">
              <span className="text-[10px] font-bold uppercase tracking-widest text-terracotta-600 dark:text-terracotta-400 block">
                Kode Undangan Ruang Kalian
              </span>
              <div className="font-mono text-3xl sm:text-4xl font-extrabold tracking-widest text-foreground selection:bg-terracotta-200">
                {currentInviteCode || 'KITA24'}
              </div>
              <div className="flex items-center justify-center gap-2 pt-1">
                <Button size="sm" variant="outline" onClick={() => handleCopy(currentInviteCode)} className="text-xs font-semibold">
                  {copiedCode === currentInviteCode ? <><Check className="w-3.5 h-3.5 mr-1 text-emerald-600" /><span>Tersalin!</span></> : <><Copy className="w-3.5 h-3.5 mr-1" /><span>Salin Kode</span></>}
                </Button>
                <Button size="sm" variant="primary" onClick={() => handleShareWhatsApp(currentInviteCode)} className="text-xs font-semibold">
                  <Share2 className="w-3.5 h-3.5 mr-1" />
                  <span>Kirim WhatsApp</span>
                </Button>
              </div>
            </div>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5 max-w-md mx-auto">
              <Button variant="primary" onClick={() => setCurrentView('home')} className="w-full sm:w-auto text-xs font-medium">
                <span>Masuk ke Beranda Sekarang</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </Button>
              <button type="button" onClick={() => setTab('create')} className="text-xs text-foreground-muted hover:text-foreground py-2 px-3 transition-colors cursor-pointer">
                Ganti Pengaturan Ruangan
              </button>
            </div>
          </div>
        )}

        {tab === 'rooms' && (
          <div className="space-y-4">
            {userRooms.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-surface-subtle border border-border border-dashed space-y-3">
                <p className="text-xs text-foreground-muted">Kamu belum memiliki ruangan pasangan.</p>
                <Button size="sm" variant="primary" onClick={() => setTab('create')}>+ Buat Ruang Baru</Button>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[360px] overflow-y-auto">
                {userRooms.map((room) => {
                  const isActive = couple?.id === room.id;
                  return (
                    <div key={room.id} className={`p-4 rounded-2xl border ${isActive ? 'bg-terracotta-50/40 border-terracotta-300' : 'bg-surface border-border'}`}>
                      <div className="flex justify-between items-center">
                        <h4 className="font-semibold text-sm">{room.couple_name}</h4>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" onClick={() => handleSwitchRoom(room.id)}>Masuk</Button>
                          <Button size="sm" variant="ghost" onClick={() => setRoomToDelete(room.id)} className="text-rose-500"><Trash2 className="w-4 h-4"/></Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'create' && (
          <form onSubmit={handleCreate} className="space-y-4">
            <Input label="Nama Ruang" value={coupleName} onChange={(e) => setCoupleName(e.target.value)} required />
            <Input label="Tanggal Mulai" type="date" value={relationshipDate} onChange={(e) => setRelationshipDate(e.target.value)} required />
            <Input label="Kota / Lokasi (Opsional)" value={roomCity} onChange={(e) => setRoomCity(e.target.value)} placeholder="Contoh: Jakarta" helperText="Untuk menghitung jarak LDR." />
            <Input label="Tanggal Pertemuan Berikutnya (Opsional)" type="date" value={nextMeetDate} onChange={(e) => setNextMeetDate(e.target.value)} />
            <Button type="submit" variant="primary" className="w-full" isLoading={isLoading}>Buat Ruang →</Button>
          </form>
        )}

        {tab === 'join' && (
          <form onSubmit={handleJoin} className="space-y-4">
            <Input label="Kode Undangan" value={inviteCode} onChange={(e) => setInviteCode(e.target.value.toUpperCase())} placeholder="KITA24" required />
            <Input label="Kota / Lokasi Kamu (Opsional)" value={joinCity} onChange={(e) => setJoinCity(e.target.value)} />
            <Button type="submit" variant="primary" className="w-full" isLoading={isLoading}><KeyRound className="w-4 h-4 mr-2"/> Gabung →</Button>
          </form>
        )}

        <div className="pt-4 border-t border-border flex justify-between text-xs text-foreground-muted">
          <button onClick={() => setCurrentView('landing')} className="hover:text-foreground">← Landing Page</button>
          <button onClick={() => loginDemo()} className="text-terracotta-600 font-medium">Demo Mode →</button>
        </div>
      </div>
    </div>
  );
};
