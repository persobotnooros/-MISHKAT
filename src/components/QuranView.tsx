import { Bookmark, Check, Copy, LayoutGrid, Minus, Plus, Search, ArrowRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { OFFLINE_SURAHS, SURAH_LIST, fetchSurahWithTafsir, getSurahPageRange } from '../data/quran';
import type { AyahItem, BookmarkInfo, KhatmaRecord, SurahMeta } from '../types';

interface QuranViewProps {
  bookmark: BookmarkInfo | null;
  onSaveBookmark: (bookmark: BookmarkInfo) => void;
  fontSize: number;
  onChangeFontSize: (size: number) => void;
  initialSurahNumber?: number | null;
  onClearInitialSurah?: () => void;
  activeKhatma?: KhatmaRecord;
  onConfirmSurahPagesRead?: (surahNumber: number, startPage: number, endPage: number, versesCount: number) => void;
  onOpenKhatma?: () => void;
}

type SurahFilter = 'all' | 'offline' | 'makki' | 'madani' | 'bookmarked';

export function QuranView({
  bookmark,
  onSaveBookmark,
  fontSize,
  onChangeFontSize,
  initialSurahNumber,
  onClearInitialSurah,
  activeKhatma,
  onConfirmSurahPagesRead,
  onOpenKhatma,
}: QuranViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<SurahFilter>('all');
  const [selectedSurah, setSelectedSurah] = useState<SurahMeta>(() => {
    const found = SURAH_LIST.find((s) => s.number === (initialSurahNumber ?? bookmark?.surahNumber ?? 1));
    return found ?? SURAH_LIST[0];
  });
  const [showListOnMobile, setShowListOnMobile] = useState(false);
  const [ayahs, setAyahs] = useState<AyahItem[]>(() => OFFLINE_SURAHS[1]);
  const [source, setSource] = useState<'api' | 'offline'>('offline');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showTafsir, setShowTafsir] = useState(true);
  const [copiedAyah, setCopiedAyah] = useState<number | null>(null);

  useEffect(() => {
    if (initialSurahNumber) {
      const target = SURAH_LIST.find((s) => s.number === initialSurahNumber);
      if (target) {
        setSelectedSurah(target);
        setShowListOnMobile(false);
      }
      onClearInitialSurah?.();
    }
  }, [initialSurahNumber, onClearInitialSurah]);

  useEffect(() => {
    let active = true;
    const offline = OFFLINE_SURAHS[selectedSurah.number];
    if (offline) {
      // Show offline Riwayat Qalun immediately with zero flicker
      setAyahs(offline);
      setSource('offline');
      setErrorMessage(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    fetchSurahWithTafsir(selectedSurah.number).then((res) => {
      if (!active) return;
      setAyahs(res.ayahs);
      setSource(res.source);
      setErrorMessage(res.errorMessage ?? null);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [selectedSurah]);

  const filteredSurahs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SURAH_LIST.filter((s) => {
      if (filter === 'offline' && !s.offlineAvailable) return false;
      if (filter === 'makki' && s.revelation !== 'makki') return false;
      if (filter === 'madani' && s.revelation !== 'madani') return false;
      if (filter === 'bookmarked' && s.number !== bookmark?.surahNumber) return false;
      if (!q) return true;
      return (
        s.nameAr.includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        String(s.number) === q
      );
    });
  }, [search, filter, bookmark]);

  const handleCopyAyah = async (ayah: AyahItem) => {
    const text = `﴿${ayah.text}﴾ [سورة ${selectedSurah.nameAr}: ${ayah.numberInSurah}]`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAyah(ayah.numberInSurah);
      window.setTimeout(() => setCopiedAyah(null), 1600);
    } catch {
      // Clipboard unavailable in some sandboxes
    }
  };

  const handleSelectSurah = (surah: SurahMeta) => {
    setSelectedSurah(surah);
    setShowListOnMobile(false);
  };

  const isBookmarked = (ayahNum: number) =>
    bookmark?.surahNumber === selectedSurah.number && bookmark?.ayahNumber === ayahNum;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-emerald-950/10 pb-5 dark:border-emerald-900/50">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-emerald-950 dark:text-white">
            القرآن الكريم والتفسير
          </h1>
          <p className="text-sm text-emerald-950/70 dark:text-emerald-100/70">
            قراءة ميسّرة برواية قالون عن نافع للسور المحفوظة محلياً، مع التفسير الميسّر وعلامات الحفظ.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowListOnMobile((v) => !v)}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-emerald-950/15 bg-white px-4 text-sm font-semibold text-emerald-900 lg:hidden dark:border-emerald-800 dark:bg-[#072118] dark:text-amber-300"
        >
          <ArrowRight className={`h-4 w-4 transition-transform ${showListOnMobile ? 'rotate-180' : ''}`} />
          <span>{showListOnMobile ? 'العودة للقراءة' : 'فهرس السور (114)'}</span>
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Surah Index Sidebar */}
        <aside
          className={`${
            showListOnMobile ? 'block' : 'hidden'
          } lg:block lg:col-span-4 rounded-2xl border border-emerald-950/10 bg-white p-4 dark:border-emerald-900/50 dark:bg-[#072118]`}
        >
          <div className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-950/45 dark:text-emerald-200/45" />
              <label htmlFor="surah-search" className="sr-only">
                ابحث عن سورة
              </label>
              <input
                id="surah-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث باسم السورة أو رقمها..."
                className="h-11 w-full rounded-xl border border-emerald-950/12 bg-[#f6f7f4] pe-3 ps-9 text-sm text-emerald-950 placeholder:text-emerald-950/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-emerald-800/70 dark:bg-[#04150f] dark:text-white dark:placeholder:text-emerald-200/45"
              />
            </div>

            <div className="flex flex-wrap gap-1 rounded-xl bg-[#f6f7f4] p-1 dark:bg-[#04150f]" role="tablist" aria-label="تصفية السور">
              {(
                [
                  ['all', 'الكل'],
                  ['offline', 'بدون نت'],
                  ['makki', 'مكية'],
                  ['madani', 'مدنية'],
                  ['bookmarked', 'المحفوظة'],
                ] as Array<[SurahFilter, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={filter === id}
                  onClick={() => setFilter(id)}
                  className={`flex-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                    filter === id
                      ? 'bg-emerald-900 text-white dark:bg-amber-500 dark:text-[#04150f]'
                      : 'text-emerald-950/70 hover:text-emerald-950 dark:text-emerald-100/70 dark:hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <ul className="mt-4 max-h-[540px] divide-y divide-emerald-950/8 overflow-y-auto pe-1 dark:divide-emerald-900/40">
            {filteredSurahs.length === 0 ? (
              <li className="py-8 text-center text-sm text-emerald-950/60 dark:text-emerald-200/60">
                لا توجد سور مطابقة لبحثك.
              </li>
            ) : (
              filteredSurahs.map((s) => {
                const isActive = selectedSurah.number === s.number;
                return (
                  <li key={s.number}>
                    <button
                      type="button"
                      onClick={() => handleSelectSurah(s)}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                        isActive
                          ? 'bg-emerald-900/10 text-emerald-950 dark:bg-amber-500/15 dark:text-amber-200'
                          : 'text-emerald-950 hover:bg-emerald-950/5 dark:text-emerald-50 dark:hover:bg-emerald-900/30'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-950/12 text-xs font-bold tabular-nums dark:border-emerald-800/80">
                          {s.number}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold">{s.nameAr}</p>
                          <p className="truncate text-xs text-emerald-950/55 dark:text-emerald-200/55">
                            {s.revelation === 'makki' ? 'مكية' : 'مدنية'} · {s.ayahCount} آية
                            {s.offlineAvailable ? ' · محفوظة' : ''}
                          </p>
                        </div>
                      </div>
                      {bookmark?.surahNumber === s.number && (
                        <Bookmark className="h-4 w-4 shrink-0 fill-amber-500 text-amber-500" />
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </aside>

        {/* Surah Reading Panel */}
        <section
          className={`${
            showListOnMobile ? 'hidden lg:block' : 'block'
          } lg:col-span-8 rounded-2xl border border-emerald-950/10 bg-white p-5 sm:p-8 dark:border-emerald-900/50 dark:bg-[#072118]`}
        >
          {/* Reader Header & Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-emerald-950/10 pb-5 dark:border-emerald-900/50">
            <div>
              <h2 className="font-quran text-3xl font-bold text-emerald-950 dark:text-amber-200">
                سورة {selectedSurah.nameAr}
              </h2>
              <p className="mt-1 text-xs text-emerald-950/60 dark:text-emerald-200/65">
                {selectedSurah.revelation === 'makki' ? 'مكية' : 'مدنية'} ·{' '}
                {selectedSurah.ayahCount} آية ·{' '}
                {source === 'offline' ? 'رواية قالون عن نافع (نسخة محلية)' : 'النص القرآني والتفسير الميسّر (مباشر)'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowTafsir((v) => !v)}
                aria-pressed={showTafsir}
                className={`h-10 rounded-xl px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                  showTafsir
                    ? 'bg-emerald-900 text-white dark:bg-amber-500 dark:text-[#04150f]'
                    : 'border border-emerald-950/15 text-emerald-900 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-100 dark:hover:bg-[#0d3326]'
                }`}
              >
                {showTafsir ? 'إخفاء التفسير' : 'إظهار التفسير'}
              </button>

              <div className="flex items-center rounded-xl border border-emerald-950/15 dark:border-emerald-800">
                <button
                  type="button"
                  onClick={() => onChangeFontSize(Math.max(20, fontSize - 2))}
                  aria-label="تصغير خط الآيات"
                  className="flex h-10 w-10 items-center justify-center text-emerald-900 hover:bg-emerald-50 rounded-s-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-emerald-100 dark:hover:bg-[#0d3326]"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="px-2 text-xs font-semibold tabular-nums text-emerald-950/75 dark:text-emerald-100/75">
                  {fontSize}
                </span>
                <button
                  type="button"
                  onClick={() => onChangeFontSize(Math.min(42, fontSize + 2))}
                  aria-label="تكبير خط الآيات"
                  className="flex h-10 w-10 items-center justify-center text-emerald-900 hover:bg-emerald-50 rounded-e-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-emerald-100 dark:hover:bg-[#0d3326]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Integrated Qalun Khatma Explicit Reading Confirmation Bar */}
          {activeKhatma && onConfirmSurahPagesRead && (() => {
            const range = getSurahPageRange(selectedSurah.number);
            let allRead = true;
            for (let p = range.startPage; p <= range.endPage; p += 1) {
              if (activeKhatma.pageProgress[p]?.status !== 'read') {
                allRead = false;
                break;
              }
            }
            const pageLabel =
              range.startPage === range.endPage
                ? `صفحة ${range.startPage}`
                : `صفحات ${range.startPage}–${range.endPage}`;
            return (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-950/10 bg-[#f6f7f4] px-4 py-3 dark:border-emerald-800/70 dark:bg-[#04150f]">
                <div className="text-xs text-emerald-950/80 dark:text-emerald-100/80">
                  <span className="font-bold text-emerald-950 dark:text-amber-200">{activeKhatma.name}</span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span className="tabular-nums">{pageLabel} (مصحف المدينة)</span>
                  {allRead && (
                    <span className="ms-2 font-semibold text-emerald-700 dark:text-emerald-400">
                      مُسجّلة كمقروءة
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onConfirmSurahPagesRead(
                        selectedSurah.number,
                        range.startPage,
                        range.endPage,
                        selectedSurah.ayahCount
                      )
                    }
                    className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                      allRead
                        ? 'bg-emerald-800 text-white hover:bg-emerald-700 dark:bg-emerald-700'
                        : 'bg-emerald-900 text-white hover:bg-emerald-800 dark:bg-amber-500 dark:text-[#04150f] dark:hover:bg-amber-400'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{allRead ? 'مكتملة في الختمة' : 'تأكيد إتمام القراءة'}</span>
                  </button>
                  {onOpenKhatma && (
                    <button
                      type="button"
                      onClick={onOpenKhatma}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-950/15 px-3 text-xs font-semibold text-emerald-900 hover:bg-white dark:border-emerald-800 dark:text-amber-200 dark:hover:bg-[#0d3326]"
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                      <span>الختمة</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Basmalah (except At-Tawbah 9) */}
          {selectedSurah.number !== 9 && (
            <p className="font-quran my-6 text-center text-2xl sm:text-3xl text-emerald-900 dark:text-amber-300">
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </p>
          )}

          {loading ? (
            <div className="py-16 text-center text-sm text-emerald-950/65 dark:text-emerald-200/65">
              جارٍ تحميل آيات سورة {selectedSurah.nameAr} والتفسير الميسّر...
            </div>
          ) : errorMessage ? (
            <div className="space-y-4 rounded-xl border border-amber-500/30 bg-amber-50 p-6 text-center dark:bg-amber-950/25">
              <p className="text-sm leading-7 text-amber-950 dark:text-amber-100">{errorMessage}</p>
              <button
                type="button"
                onClick={() => setSelectedSurah(SURAH_LIST[0])}
                className="inline-flex h-10 items-center rounded-xl bg-emerald-900 px-5 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-amber-500 dark:text-[#04150f]"
              >
                فتح سورة الفاتحة
              </button>
            </div>
          ) : (
            <div className="divide-y divide-emerald-950/10 dark:divide-emerald-900/40">
              {ayahs.map((ayah) => {
                const marked = isBookmarked(ayah.numberInSurah);
                return (
                  <article key={ayah.numberInSurah} className="py-6 first:pt-2 space-y-3">
                    <p
                      className="font-quran text-emerald-950 dark:text-emerald-50"
                      style={{ fontSize: `${fontSize}px`, lineHeight: 2.25 }}
                    >
                      {ayah.text}{' '}
                      <span
                        className="inline-flex items-center justify-center align-middle text-[0.65em] font-bold text-amber-700 dark:text-amber-300 tabular-nums"
                        aria-label={`آية ${ayah.numberInSurah}`}
                      >
                        ﴿{ayah.numberInSurah}﴾
                      </span>
                    </p>

                    {showTafsir && ayah.tafsir && (
                      <p className="text-sm leading-7 text-emerald-950/75 dark:text-emerald-100/75">
                        <span className="font-semibold text-emerald-900 dark:text-amber-300">
                          التفسير:{' '}
                        </span>
                        {ayah.tafsir}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          onSaveBookmark({
                            surahNumber: selectedSurah.number,
                            ayahNumber: ayah.numberInSurah,
                            surahNameAr: selectedSurah.nameAr,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        aria-pressed={marked}
                        className={`inline-flex min-h-[34px] items-center gap-1.5 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded ${
                          marked
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-emerald-950/60 hover:text-emerald-900 dark:text-emerald-200/60 dark:hover:text-amber-200'
                        }`}
                      >
                        <Bookmark className={`h-3.5 w-3.5 ${marked ? 'fill-current' : ''}`} />
                        <span>{marked ? 'علامة القراءة محفوظة' : 'حفظ كعلامة قراءة'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleCopyAyah(ayah)}
                        className="inline-flex min-h-[34px] items-center gap-1.5 font-semibold text-emerald-950/60 transition-colors hover:text-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded dark:text-emerald-200/60 dark:hover:text-amber-200"
                      >
                        {copiedAyah === ayah.numberInSurah ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                            <span>تم النسخ</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>نسخ الآية</span>
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
