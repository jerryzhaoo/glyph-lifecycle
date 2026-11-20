import React, { useMemo, useState } from 'react';
import {
  Award,
  Bookmark,
  BookOpen,
  Calendar,
  ChevronRight,
  Compass,
  Crown,
  Download,
  Eye,
  EyeOff,
  Feather,
  Film,
  Flame,
  Globe,
  Heart,
  Layers,
  LayoutGrid,
  Lock,
  LockOpen,
  MoreHorizontal,
  Palette,
  Play,
  RefreshCw,
  Scale,
  Search,
  Share2,
  Sliders,
  Sparkles,
  Stamp,
  Sun,
  Trash2,
  UserCheck,
  Wand2,
} from 'lucide-react';
import {
  analyzeBirthBazi,
  ClassicSourceType,
  CURATED_NAMES_POOL,
  DAILY_AUSPICIOUS_NAME,
  evaluateUserProvidedName,
  GeneratedNameItem,
  generateEnglishNamesFromChinese,
  PAPER_THEMES,
  PaperThemeId,
  PERSONALITY_TRAIT_TAGS,
  PersonalityTraitTag,
  SHICHEN_OPTIONS,
  SIGNATURE_STYLES,
  SignatureStyleId,
  SURNAME_PINYIN_MAP,
  VibeTag,
  WuxingType,
} from './data/nameData';
import {
  INK_COLOR_MAP,
  InkColorId,
  SignatureCanvasPreview,
} from './components/SignatureCanvasPreview';
import { NameDetailSheet } from './components/NameDetailSheet';
import { AdUnlockScene, RewardedAdModal } from './components/RewardedAdModal';

type TabId = 'home' | 'naming' | 'signature' | 'collection';

export interface SavedSignatureItem {
  id: string;
  name: string;
  styleId: SignatureStyleId;
  styleName: string;
  paperId: PaperThemeId;
  inkColor: InkColorId;
  createdAt: string;
}

const QUICK_SURNAMES = ['赵', '钱', '孙', '李', '周', '吴', '郑', '王'];
const CLASSIC_SOURCES: ('全部' | ClassicSourceType)[] = [
  '全部',
  '诗经',
  '楚辞',
  '唐诗',
  '宋词',
  '论语周易',
];
const WUXING_LIST: ('不限' | WuxingType)[] = ['不限', '木', '火', '土', '金', '水'];
const VIBE_TAGS: VibeTag[] = [
  '清雅脱俗',
  '温润如玉',
  '书香知性',
  '大气磅礴',
  '朗朗上口',
  '星河浪漫',
];

export default function App() {
  // Active WeChat Mini-Program Bottom Tab
  const [activeTab, setActiveTab] = useState<TabId>('home');
  // Sub-mode inside "起名测名" tab: 'cn_naming' (诗典起名) | 'name_score' (姓名综合打分) | 'en_naming' (中文名取英文名)
  const [namingSubMode, setNamingSubMode] = useState<
    'cn_naming' | 'name_score' | 'en_naming'
  >('cn_naming');

  // Naming Engine State
  const [surname, setSurname] = useState<string>('林');
  const [genderFilter, setGenderFilter] = useState<'all' | 'girl' | 'boy'>('all');
  const [nameLengthFilter, setNameLengthFilter] = useState<'all' | 1 | 2>('all'); // 1: 单字名(共2字), 2: 双字名(共3字)
  // Birthday & Shichen (生辰八字)
  const [birthDate, setBirthDate] = useState<string>('2025-05-16');
  const [shichenId, setShichenId] = useState<string>('mao');
  // Desired Personality Traits (期望性格标签，支持多选)
  const [selectedTraits, setSelectedTraits] = useState<PersonalityTraitTag[]>([
    '独立清醒',
    '敏锐聪慧',
  ]);
  const [sourceFilter, setSourceFilter] = useState<'全部' | ClassicSourceType>('全部');
  const [wuxingFilter, setWuxingFilter] = useState<'不限' | WuxingType>('不限');
  const [selectedVibe, setSelectedVibe] = useState<VibeTag | 'all'>('all');
  const [activeDetailItem, setActiveDetailItem] = useState<GeneratedNameItem | null>(null);
  // Naming Ad-Gate State: user must click "生成吉名" and watch ad to reveal names
  const [namingHasGenerated, setNamingHasGenerated] = useState<boolean>(true);
  const [unlockedSurnames, setUnlockedSurnames] = useState<string[]>([]);

  // Name Scoring (姓名综合打分) State
  const [scoreNameInput, setScoreNameInput] = useState<string>('林疏影');
  const [unlockedScoreNames, setUnlockedScoreNames] = useState<string[]>([]);

  // Chinese-to-English Naming (根据中文名取英文名) State
  const [enChineseInput, setEnChineseInput] = useState<string>('林疏影');
  const [unlockedEnQueries, setUnlockedEnQueries] = useState<string[]>([]);

  // Signature Studio State
  const [sigNameInput, setSigNameInput] = useState<string>('林疏影');
  const [selectedStyleId, setSelectedStyleId] = useState<SignatureStyleId>('yibi');
  const [selectedPaperId, setSelectedPaperId] = useState<PaperThemeId>('xuan');
  const [selectedInk, setSelectedInk] = useState<InkColorId>('nongmo');
  const [strokeThickness, setStrokeThickness] = useState<number>(1);
  const [showSeal, setShowSeal] = useState<boolean>(true);
  const [sealStyle, setSealStyle] = useState<'yang' | 'yin'>('yin');
  const [replayKey, setReplayKey] = useState<number>(1);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(0.5);
  const [showTracingGuide, setShowTracingGuide] = useState<boolean>(true);
  // Signature Ad-Gate State: user enters name -> clicks "生成艺术签" -> watches ad to unlock
  const [sigHasClickedGenerate, setSigHasClickedGenerate] = useState<boolean>(true);
  // Pre-unlock "林疏影" as a live demo sample so user can immediately compare all 6 one-stroke ligature styles; any new typed name requires watching the ad
  const [unlockedSigNames, setUnlockedSigNames] = useState<string[]>(['林疏影']);
  // VIP & Stroke Tutorial Ad-Gate State: watching stroke order / adjusting speed requires watching ad or VIP!
  const [unlockedTutorialNames, setUnlockedTutorialNames] = useState<string[]>([]);
  const [isVip, setIsVip] = useState<boolean>(false);

  // Rewarded Video Ad Modal State
  const [adModal, setAdModal] = useState<{
    isOpen: boolean;
    scene: AdUnlockScene;
    targetKey: string;
    targetText: string;
  }>({
    isOpen: false,
    scene: 'naming',
    targetKey: '林',
    targetText: '「林」氏诗典高分吉名方案',
  });

  // Collections State
  const [savedNameIds, setSavedNameIds] = useState<string[]>(['shuying', 'yunqian']);
  const [savedSignatures, setSavedSignatures] = useState<SavedSignatureItem[]>([
    {
      id: 'sig-init-1',
      name: '林疏影',
      styleId: 'shanshui',
      styleName: '山水意境签',
      paperId: 'xuan',
      inkColor: 'nongmo',
      createdAt: '今日 · 宣纸典藏',
    },
    {
      id: 'sig-init-2',
      name: '苏云谦',
      styleId: 'shangwu',
      styleName: '凌云总裁签',
      paperId: 'xuanhei',
      inkColor: 'liujin',
      createdAt: '今日 · 泥金乌笺',
    },
  ]);

  // Toast Feedback inside Mini-Program
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  // Desktop layout guide toggle
  const [showDesignGuide, setShowDesignGuide] = useState<boolean>(true);

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const cleanSurname = (surname || '林').trim().slice(0, 2);
  const cleanSigName = (sigNameInput || '林疏影').trim().slice(0, 4);
  const cleanScoreName = (scoreNameInput || '林疏影').trim().slice(0, 4);
  const cleanEnChinese = (enChineseInput || '林疏影').trim().slice(0, 4);

  const isCurrentNamingUnlocked = isVip || unlockedSurnames.includes(cleanSurname);
  const isCurrentSigUnlocked = isVip || unlockedSigNames.includes(cleanSigName);
  const isCurrentTutorialUnlocked = isVip || unlockedTutorialNames.includes(cleanSigName);
  const isCurrentScoreUnlocked = isVip || unlockedScoreNames.includes(cleanScoreName);
  const isCurrentEnUnlocked = isVip || unlockedEnQueries.includes(cleanEnChinese);

  // Real-time Bazi analysis from selected birthDate + shichenId
  const currentBazi = useMemo(
    () => analyzeBirthBazi(birthDate, shichenId),
    [birthDate, shichenId]
  );

  const toggleTrait = (trait: PersonalityTraitTag) => {
    setSelectedTraits((prev) =>
      prev.includes(trait) ? prev.filter((t) => t !== trait) : [...prev, trait]
    );
  };

  // Filtered Names List
  const filteredNames = useMemo(() => {
    return CURATED_NAMES_POOL.filter((item) => {
      if (genderFilter !== 'all' && item.gender !== 'neutral' && item.gender !== genderFilter) {
        return false;
      }
      if (nameLengthFilter !== 'all' && item.chars.length !== nameLengthFilter) {
        return false;
      }
      if (sourceFilter !== '全部' && item.sourceType !== sourceFilter) {
        return false;
      }
      if (
        wuxingFilter !== '不限' &&
        !item.chars.some((c) => c.wuxing === wuxingFilter)
      ) {
        return false;
      }
      if (selectedVibe !== 'all' && !item.vibes.includes(selectedVibe)) {
        return false;
      }
      return true;
    }).sort((a, b) => {
      const aTraitMatches = (a.traits || []).filter((t) =>
        selectedTraits.includes(t)
      ).length;
      const bTraitMatches = (b.traits || []).filter((t) =>
        selectedTraits.includes(t)
      ).length;
      return bTraitMatches - aTraitMatches || b.score - a.score;
    });
  }, [
    genderFilter,
    nameLengthFilter,
    sourceFilter,
    wuxingFilter,
    selectedVibe,
    selectedTraits,
  ]);

  // Comprehensive Score Report for User-Provided Name
  const currentScoreReport = useMemo(
    () =>
      evaluateUserProvidedName(
        cleanScoreName,
        genderFilter,
        birthDate,
        shichenId,
        selectedTraits
      ),
    [cleanScoreName, genderFilter, birthDate, shichenId, selectedTraits]
  );

  // English Name Recommendations from Chinese Name + Traits
  const currentEnglishList = useMemo(
    () =>
      generateEnglishNamesFromChinese(
        cleanEnChinese,
        genderFilter,
        selectedTraits
      ),
    [cleanEnChinese, genderFilter, selectedTraits]
  );

  const currentStyleConfig = useMemo(
    () =>
      SIGNATURE_STYLES.find((s) => s.id === selectedStyleId) || SIGNATURE_STYLES[0],
    [selectedStyleId]
  );

  const currentPaperConfig = useMemo(
    () => PAPER_THEMES.find((p) => p.id === selectedPaperId) || PAPER_THEMES[0],
    [selectedPaperId]
  );

  const handleToggleSaveName = (item: GeneratedNameItem) => {
    setSavedNameIds((prev) => {
      const exists = prev.includes(item.id);
      if (exists) {
        triggerToast(`已从名册移除「${surname}${item.givenName}」`);
        return prev.filter((id) => id !== item.id);
      } else {
        triggerToast(`已将「${surname}${item.givenName}」收入雅集名册`);
        return [item.id, ...prev];
      }
    });
  };

  // Trigger Naming Generation -> Open Rewarded Ad Modal
  const handleRequestNamingGenerate = () => {
    setNamingHasGenerated(true);
    if (isCurrentNamingUnlocked) {
      triggerToast(`已为您刷新「${cleanSurname}」氏诗典吉名方案`);
      return;
    }
    setAdModal({
      isOpen: true,
      scene: 'naming',
      targetKey: cleanSurname,
      targetText: `「${cleanSurname}」氏 ${filteredNames.length} 组诗典吉名与八字详批`,
    });
  };

  // Trigger Name Score Evaluation -> Open Rewarded Ad Modal
  const handleRequestScoreGenerate = () => {
    if (isCurrentScoreUnlocked) {
      triggerToast(`已结合八字重新测算「${cleanScoreName}」综合评分`);
      return;
    }
    setAdModal({
      isOpen: true,
      scene: 'name_score',
      targetKey: cleanScoreName,
      targetText: `「${cleanScoreName}」结合生辰八字(${currentBazi.ganzhiYear})综合打分与详批`,
    });
  };

  // Trigger English Name Generation -> Open Rewarded Ad Modal
  const handleRequestEnglishGenerate = () => {
    if (isCurrentEnUnlocked) {
      triggerToast(`已根据「${cleanEnChinese}」刷新高阶英文名匹配方案`);
      return;
    }
    setAdModal({
      isOpen: true,
      scene: 'english_name',
      targetKey: cleanEnChinese,
      targetText: `中文名「${cleanEnChinese}」专属谐音/意境高阶英文名方案`,
    });
  };
  // Trigger Signature Generation -> Open Rewarded Ad Modal
  const handleRequestSignatureGenerate = (customName?: string) => {
    const targetName = (customName || cleanSigName || '林疏影').trim().slice(0, 4);
    setSigHasClickedGenerate(true);
    if (isVip || unlockedSigNames.includes(targetName)) {
      setReplayKey((k) => k + 1);
      triggerToast(`已为您重新挥毫「${targetName}」艺术签`);
      return;
    }
    setAdModal({
      isOpen: true,
      scene: 'signature',
      targetKey: targetName,
      targetText: `「${targetName}」 · ${currentStyleConfig.name}手写艺术签`,
    });
  };

  // Trigger Stroke Order & Speed Tutorial Unlock -> Open VIP / Rewarded Ad Modal
  const handleRequestTutorialUnlock = () => {
    const targetName = cleanSigName || '林疏影';
    setAdModal({
      isOpen: true,
      scene: 'stroke_tutorial',
      targetKey: targetName,
      targetText: `「${targetName}」(${currentStyleConfig.name}) 逐笔下笔顺序 & 0.25x慢放跟练`,
    });
  };

  // Activate Lifetime VIP
  const handleActivateVip = () => {
    setIsVip(true);
    setAdModal((prev) => ({ ...prev, isOpen: false }));
    triggerToast('尊享 VIP 已开通！已为您解锁全流派下笔顺序慢放与无限免广告特权');
  };

  // Callback when user finishes watching the 5s Rewarded Video Ad
  const handleAdRewardSuccess = () => {
    const { scene, targetKey } = adModal;
    setAdModal((prev) => ({ ...prev, isOpen: false }));

    if (scene === 'naming') {
      setUnlockedSurnames((prev) =>
        prev.includes(targetKey) ? prev : [...prev, targetKey]
      );
      triggerToast(`激励广告完成！已为您揭晓「${targetKey}」氏全部诗典吉名`);
    } else if (scene === 'name_score') {
      setUnlockedScoreNames((prev) =>
        prev.includes(targetKey) ? prev : [...prev, targetKey]
      );
      triggerToast(`激励广告完成！已为您揭晓「${targetKey}」综合八字打分报告`);
    } else if (scene === 'english_name') {
      setUnlockedEnQueries((prev) =>
        prev.includes(targetKey) ? prev : [...prev, targetKey]
      );
      triggerToast(`激励广告完成！已为您揭晓「${targetKey}」专属英文名方案`);
    } else if (scene === 'stroke_tutorial') {
      setUnlockedTutorialNames((prev) =>
        prev.includes(targetKey) ? prev : [...prev, targetKey]
      );
      triggerToast(`激励广告完成！已解锁「${targetKey}」逐笔下笔顺序与倍速跟练`);
    } else {
      setUnlockedSigNames((prev) =>
        prev.includes(targetKey) ? prev : [...prev, targetKey]
      );
      setReplayKey((k) => k + 1);
      triggerToast(`激励广告完成！已为您揭封印「${targetKey}」专属艺术签`);
    }
  };

  // Seamless Cross-Pollination: Jump from a Name to Signature Studio
  const handleJumpToSignature = (fullName: string) => {
    setSigNameInput(fullName);
    setActiveDetailItem(null);
    setActiveTab('signature');
    setSigHasClickedGenerate(true);
    if (!unlockedSigNames.includes(fullName)) {
      setAdModal({
        isOpen: true,
        scene: 'signature',
        targetKey: fullName,
        targetText: `「${fullName}」 · ${currentStyleConfig.name}手写艺术签`,
      });
    } else {
      setReplayKey((k) => k + 1);
      triggerToast(`已为您切换至「${fullName}」专属艺术签`);
    }
  };

  // Save current signature to Collection
  const handleSaveCurrentSignature = () => {
    if (!isCurrentSigUnlocked) {
      handleRequestSignatureGenerate();
      return;
    }
    const clean = (sigNameInput || '林疏影').trim().slice(0, 4);
    const newEntry: SavedSignatureItem = {
      id: `sig-${Date.now()}`,
      name: clean,
      styleId: selectedStyleId,
      styleName: currentStyleConfig.name,
      paperId: selectedPaperId,
      inkColor: selectedInk,
      createdAt: `刚刚 · ${currentPaperConfig.name}`,
    };
    setSavedSignatures((prev) => [newEntry, ...prev]);
    triggerToast(`已装裱收藏「${clean} · ${currentStyleConfig.name}」`);
  };

  // Export actual PNG image of the signature card
  const handleDownloadSignaturePoster = () => {
    if (!isCurrentSigUnlocked) {
      handleRequestSignatureGenerate();
      return;
    }
    const cleanName = (sigNameInput || '林疏影').trim().slice(0, 4);
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 1. Clean Background Paper (NO anti-screenshot watermark on downloaded HD poster!)
    ctx.fillStyle = currentPaperConfig.bgHex;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 2. Border Frame
    ctx.strokeStyle = currentPaperConfig.borderHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

    // 3. Title Inscription
    ctx.fillStyle = currentPaperConfig.textSubtle;
    ctx.font = '20px "Noto Serif SC", serif';
    ctx.fillText(`字生字灭 · ${currentStyleConfig.name}典藏笺`, 52, 68);

    // 4. Main Calligraphic Characters & Style-Specific One-Stroke Loop
    const inkHex =
      currentPaperConfig.id === 'xuanhei' && selectedInk === 'nongmo'
        ? '#F3E7D3'
        : INK_COLOR_MAP[selectedInk].hex;

    const nameChars = Array.from(cleanName);
    const charCoords = [
      { x: 310, y: 245, size: 192, rot: -10 },
      { x: 465, y: 262, size: 132, rot: -6 },
      { x: 615, y: 238, size: 162, rot: -12 },
      { x: 745, y: 226, size: 142, rot: -12 },
    ];
    nameChars.forEach((ch, idx) => {
      const spec = charCoords[idx] || charCoords[charCoords.length - 1];
      ctx.save();
      ctx.translate(
        nameChars.length === 2 ? spec.x + 65 : spec.x,
        spec.y
      );
      ctx.rotate((spec.rot * Math.PI) / 180);
      ctx.fillStyle = inkHex;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${spec.size}px "Zhi Mang Xing", "Ma Shan Zheng", "Noto Serif SC", cursive`;
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    });

    // 5. Imperial Dragon Loop / Calligraphic Flourish Stroke
    ctx.strokeStyle = inkHex;
    ctx.lineWidth = 3.2 + strokeThickness * 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(325, 275);
    ctx.bezierCurveTo(480, 260, 680, 265, 760, 250);
    ctx.bezierCurveTo(910, 225, 860, 445, 465, 420);
    ctx.bezierCurveTo(110, 395, 65, 275, 195, 175);
    ctx.bezierCurveTo(325, 85, 695, 135, 895, 295);
    ctx.stroke();

    // Red seal stamp
    if (showSeal) {
      ctx.fillStyle = '#C83C23';
      ctx.fillRect(790, 370, 92, 92);
      ctx.fillStyle = '#FAF6EE';
      ctx.font = 'bold 28px "Noto Serif SC", serif';
      ctx.textAlign = 'center';
      const sealChars = cleanName.slice(-2);
      ctx.fillText(`${sealChars[0] || '墨'}之`, 836, 410);
      ctx.fillText(`${sealChars[1] || '韵'}印`, 836, 446);
    }

    const link = document.createElement('a');
    link.download = `${cleanName}-${currentStyleConfig.name}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    triggerToast(`已自动去除防盗水印，导出「${cleanName}」高清宣纸签名图`);
  };

  const savedNameObjects = useMemo(
    () => CURATED_NAMES_POOL.filter((item) => savedNameIds.includes(item.id)),
    [savedNameIds]
  );

  return (
    <div className="min-h-screen bg-[#E6DFD1] text-[#1C1917] flex flex-col lg:flex-row items-center lg:items-start justify-center gap-7 px-3 py-5 lg:py-8 lg:px-8">
      {/* ================= LEFT / CENTER: WECHAT MINI PROGRAM PHONE SIMULATOR ================= */}
      <div className="relative w-full max-w-[392px] h-[828px] rounded-[46px] bg-[#231F1D] p-[11px] shadow-[0_28px_70px_-15px_rgba(28,25,23,0.42)] border border-[#B8863B]/35 shrink-0 flex flex-col">
        {/* Hardware Speaker Cutout */}
        <div className="absolute top-[18px] left-1/2 -translate-x-1/2 z-50 w-24 h-5 bg-[#12100F] rounded-full flex items-center justify-center gap-2">
          <span className="w-8 h-1 rounded-full bg-[#2C2826]" />
          <span className="w-2 h-2 rounded-full bg-[#1E293B]" />
        </div>

        {/* Inner Mini-Program Screen Viewport */}
        <div className="relative w-full h-full rounded-[36px] xuan-paper-bg overflow-hidden flex flex-col">
          {/* 1. WeChat iOS Status Bar + Official Capsule Header */}
          <header className="pt-8 pb-2.5 px-4 bg-[#F8F5EE]/90 backdrop-blur-md border-b border-[#B8863B]/15 shrink-0 z-30">
            <div className="flex items-center justify-between text-[11px] font-mono-num text-[#1C1917] mb-2 px-1">
              <span className="font-semibold">09:41</span>
              <div className="flex items-center gap-1.5 text-[10px]">
                <span>5G</span>
                <div className="w-5 h-2.5 rounded-[3px] border border-[#1C1917] p-[1.5px] flex items-center">
                  <div className="w-3.5 h-full bg-[#1C1917] rounded-[1px]" />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              {/* Page Title with Cinnabar Seal Badge */}
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-[4px] bg-[#C83C23] text-[#FAF6EE] font-serif-cn text-[11px] font-bold flex items-center justify-center shadow-xs">
                  字
                </span>
                <div>
                  <h1 className="font-serif-cn font-bold text-[16px] text-[#1C1917] leading-tight tracking-wide">
                    {activeTab === 'home' && '字生字灭'}
                    {activeTab === 'naming' && '字生字灭 · 起名'}
                    {activeTab === 'signature' && '字生字灭 · 艺术签'}
                    {activeTab === 'collection' && '字生字灭 · 名册'}
                  </h1>
                </div>
              </div>

              {/* Authentic WeChat Top-Right Capsule Button */}
              <div className="h-[30px] px-2.5 rounded-full bg-white/85 border border-black/10 flex items-center gap-2.5 shadow-2xs">
                <button
                  onClick={() => triggerToast('已生成小程序分享海报卡片')}
                  className="text-[#1C1917] hover:opacity-70 transition-opacity cursor-pointer"
                  title="小程序菜单"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>
                <span className="w-px h-3.5 bg-black/15" />
                <button
                  onClick={() => setActiveTab('home')}
                  className="w-4 h-4 rounded-full border-[1.5px] border-[#1C1917] flex items-center justify-center cursor-pointer"
                  title="返回首页"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1C1917]" />
                </button>
              </div>
            </div>
          </header>

          {/* Toast Overlay */}
          {toastMsg && (
            <div className="absolute top-24 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 rounded-full bg-[#1C1917]/92 text-[#FAF6EE] text-xs shadow-lg flex items-center gap-1.5 whitespace-nowrap border border-[#B8863B]/40">
              <Sparkles className="w-3.5 h-3.5 text-[#E5B869]" />
              <span>{toastMsg}</span>
            </div>
          )}

          {/* 2. Main Scrollable Mini-Program Body */}
          <main className="flex-1 overflow-y-auto no-scrollbar px-3.5 pt-3 pb-6 space-y-3.5">
            {/* ==================== TAB 1: HOME (寻名台) ==================== */}
            {activeTab === 'home' && (
              <>
                {/* Unified Fast Name & Surname Bar */}
                <div className="bg-[#FFFCF7] rounded-2xl p-3 gold-hairline shadow-2xs">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-medium text-[#57534E] flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-[#C83C23]" />
                      输入姓氏或姓名 · 开启诗典起名与艺术签
                    </span>
                    <span className="text-[10px] text-[#B8863B] bg-[#EFEAD8]/75 px-2 py-0.5 rounded-full font-medium">
                      双擎智能推演
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={sigNameInput}
                        maxLength={4}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSigNameInput(val);
                          setSigHasClickedGenerate(false);
                          if (val.trim().length >= 1) {
                            setSurname(val.trim().slice(0, 1));
                          }
                        }}
                        placeholder="输入姓氏(如:林)或姓名(如:林疏影)"
                        className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#F8F5EE] border border-[#B8863B]/25 text-xs text-[#1C1917] focus:outline-none focus:border-[#C83C23]"
                      />
                    </div>
                    <button
                      onClick={() => {
                        if (sigNameInput.trim().length === 1) {
                          setSurname(sigNameInput.trim());
                          setActiveTab('naming');
                          handleRequestNamingGenerate();
                        } else {
                          setActiveTab('signature');
                          handleRequestSignatureGenerate(sigNameInput.trim());
                        }
                      }}
                      className="px-3 py-2 rounded-xl bg-[#C83C23] text-white text-xs font-medium shrink-0 hover:bg-[#B2321B] transition-colors cursor-pointer"
                    >
                      立即生成
                    </button>
                  </div>
                </div>

                {/* Hero Dual Portal Bento Grid (Core Layout Highlight) */}
                <div className="grid grid-cols-2 gap-2.5">
                  {/* Portal A: Poetic Baby/Self Naming */}
                  <button
                    onClick={() => {
                      setNamingSubMode('cn_naming');
                      setActiveTab('naming');
                    }}
                    className="group relative text-left rounded-2xl p-3.5 bg-gradient-to-br from-[#FFFCF7] via-[#FAF3E6] to-[#F2E6D0] border border-[#B8863B]/30 shadow-xs hover:border-[#C83C23]/50 transition-all overflow-hidden cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-xl bg-[#C83C23]/12 border border-[#C83C23]/25 flex items-center justify-center text-[#C83C23] mb-2.5">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div className="flex items-center gap-1">
                      <h2 className="font-serif-cn font-bold text-[16px] text-[#1C1917]">
                        诗典起名
                      </h2>
                      <ChevronRight className="w-3.5 h-3.5 text-[#C83C23] group-hover:translate-x-0.5 transition-transform" />
                    </div>
                    <p className="text-[11px] text-[#57534E] mt-1 leading-snug">
                      生辰八字 · 期望性格
                    </p>
                    <div className="mt-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#C83C23] text-white text-[10px]">
                      <span>单双字 / 典籍 / 英文名</span>
                    </div>
                    <span className="absolute -right-2 -bottom-3 font-serif-cn text-[54px] font-bold text-[#B8863B]/10 select-none pointer-events-none">
                      名
                    </span>
                  </button>

                  {/* Portal B: Artistic Calligraphic Signature */}
                  <button
                    onClick={() => setActiveTab('signature')}
                    className="group relative text-left rounded-2xl p-3.5 bg-gradient-to-br from-[#231F1D] via-[#2C2623] to-[#1A1715] text-[#FAF6EE] border border-[#B8863B]/40 shadow-xs hover:border-[#E5B869] transition-all overflow-hidden cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-xl bg-[#B8863B]/25 border border-[#E5B869]/40 flex items-center justify-center text-[#E5B869] mb-2.5">
                      <Feather className="w-4 h-4" />
                    </div>
                    <div className="flex items-center gap-1">
                      <h2 className="font-serif-cn font-bold text-[16px] text-[#FAF6EE]">
                        艺术签定制
                      </h2>
                      <ChevronRight className="w-3.5 h-3.5 text-[#E5B869] group-hover:translate-x-0.5 transition-transform" />
                    </div>
                    <p className="text-[11px] text-[#D6CFC7] mt-1 leading-snug">
                      8大流派 · 逐笔慢放
                    </p>
                    <div className="mt-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#B8863B] text-[#181615] font-medium text-[10px]">
                      <span>宣纸朱印 · 大师手写</span>
                    </div>
                    <span className="absolute -right-1 -bottom-3 font-brush-xing text-[58px] text-[#E5B869]/15 select-none pointer-events-none">
                      签
                    </span>
                  </button>
                </div>

                {/* Secondary Dual Feature Pills: Name Scoring + Chinese-to-English Naming */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() => {
                      setNamingSubMode('name_score');
                      setActiveTab('naming');
                    }}
                    className="p-3 rounded-2xl bg-[#FFFCF7] gold-hairline flex items-center gap-2.5 text-left hover:border-[#C83C23]/45 transition-all cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-xl bg-[#3D6B5E]/12 text-[#3D6B5E] flex items-center justify-center shrink-0">
                      <Scale className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-serif-cn font-bold text-xs text-[#1C1917] flex items-center gap-1">
                        <span>姓名综合打分</span>
                        <ChevronRight className="w-3 h-3 text-[#78716C]" />
                      </div>
                      <p className="text-[10px] text-[#78716C] truncate">
                        结合生日八字测名详批
                      </p>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      setNamingSubMode('en_naming');
                      setActiveTab('naming');
                    }}
                    className="p-3 rounded-2xl bg-[#FFFCF7] gold-hairline flex items-center gap-2.5 text-left hover:border-[#C83C23]/45 transition-all cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-xl bg-[#B8863B]/15 text-[#9C6B27] flex items-center justify-center shrink-0">
                      <Globe className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-serif-cn font-bold text-xs text-[#1C1917] flex items-center gap-1">
                        <span>中文名取英文名</span>
                        <ChevronRight className="w-3 h-3 text-[#78716C]" />
                      </div>
                      <p className="text-[10px] text-[#78716C] truncate">
                        谐音共鸣 · 意境同源
                      </p>
                    </div>
                  </button>
                </div>
                {/* Live Interactive Mini Signature Showcase Card */}
                <div className="bg-[#FFFCF7] rounded-2xl p-3.5 gold-hairline space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase tracking-widest text-[#C83C23] font-semibold">
                        名家笔意展台
                      </span>
                      <h3 className="font-serif-cn font-bold text-sm text-[#1C1917]">
                        「{sigNameInput || '林疏影'}」的专属艺术签台
                      </h3>
                    </div>
                    <button
                      onClick={() => setActiveTab('signature')}
                      className="text-xs text-[#C83C23] font-medium flex items-center gap-0.5 hover:underline cursor-pointer"
                    >
                      进入工坊精调 <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Compact Live Signature Canvas */}
                  <SignatureCanvasPreview
                    name={sigNameInput}
                    styleConfig={currentStyleConfig}
                    paperConfig={currentPaperConfig}
                    inkColor={selectedInk}
                    strokeThickness={strokeThickness}
                    showSeal={showSeal}
                    sealStyle={sealStyle}
                    replayKey={replayKey}
                    compact
                    isLocked={!isCurrentSigUnlocked}
                    hasClickedGenerate={sigHasClickedGenerate}
                    onRequestUnlock={() => handleRequestSignatureGenerate()}
                    playbackSpeed={playbackSpeed}
                    showTracingGuide={showTracingGuide}
                  />

                  {/* Quick Style Pill Switcher right on Home */}
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
                    {SIGNATURE_STYLES.map((st) => {
                      const active = st.id === selectedStyleId;
                      return (
                        <button
                          key={st.id}
                          onClick={() => {
                            setSelectedStyleId(st.id);
                            setReplayKey((k) => k + 1);
                          }}
                          className={`px-2.5 py-1 rounded-full text-[11px] whitespace-nowrap transition-all cursor-pointer ${
                            active
                              ? 'bg-[#1C1917] text-[#FAF6EE] font-medium shadow-2xs'
                              : 'bg-[#EFEAD8]/75 text-[#57534E] hover:bg-[#E5DEC9]'
                          }`}
                        >
                          {st.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Daily Auspicious Character Almanac Card (今日吉字签) */}
                <div className="bg-[#FFFCF7] rounded-2xl p-3.5 gold-hairline relative overflow-hidden">
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#3D6B5E] bg-[#3D6B5E]/10 px-2 py-0.5 rounded-md">
                      <Sun className="w-3 h-3" />
                      今日吉字日历 · {DAILY_AUSPICIOUS_NAME.solarTerm}
                    </span>
                    <span className="text-[11px] font-mono-num text-[#78716C]">
                      五行：{DAILY_AUSPICIOUS_NAME.wuxing}
                    </span>
                  </div>

                  <div className="flex items-center gap-3.5">
                    <div className="mizi-grid w-16 h-16 rounded-xl flex flex-col items-center justify-center shrink-0">
                      <span className="font-serif-cn font-bold text-xl text-[#1C1917] tracking-tight relative z-10">
                        {DAILY_AUSPICIOUS_NAME.char}
                      </span>
                      <span className="text-[9px] font-mono-num text-[#78716C] relative z-10">
                        {DAILY_AUSPICIOUS_NAME.pinyin}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="font-serif-cn text-xs font-semibold text-[#1C1917]">
                        「{DAILY_AUSPICIOUS_NAME.quote}」
                      </p>
                      <p className="text-[10px] text-[#78716C] mt-0.5">
                        —— {DAILY_AUSPICIOUS_NAME.source}
                      </p>
                      <p className="text-[11px] text-[#57534E] mt-1.5 line-clamp-2 leading-relaxed">
                        {DAILY_AUSPICIOUS_NAME.meaning}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Curated Classic Name Inspiration Preview */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-0.5">
                    <h3 className="font-serif-cn font-bold text-sm text-[#1C1917] flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5 text-[#C83C23]" />
                      国风高分美名榜（姓氏：{surname}）
                    </h3>
                    <button
                      onClick={() => setActiveTab('naming')}
                      className="text-[11px] text-[#57534E] hover:text-[#C83C23] flex items-center gap-0.5 cursor-pointer"
                    >
                      查看全部典籍吉名 <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>

                  {CURATED_NAMES_POOL.slice(0, 3).map((item) => {
                    const locked = !isCurrentNamingUnlocked;
                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          if (locked) {
                            handleRequestNamingGenerate();
                          } else {
                            setActiveDetailItem(item);
                          }
                        }}
                        className="bg-[#FFFCF7] rounded-2xl p-3.5 gold-hairline hover:border-[#C83C23]/40 transition-all cursor-pointer"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div className="px-2.5 py-1.5 rounded-xl bg-[#F8F5EE] border border-[#B8863B]/25 text-center">
                              <div className="text-[10px] text-[#78716C] font-mono-num">
                                {SURNAME_PINYIN_MAP[surname] || 'lín'}{' '}
                                {locked
                                  ? item.chars.length === 1
                                    ? '***'
                                    : '*** ***'
                                  : item.chars.map((c) => c.pinyin).join(' ')}
                              </div>
                              <div className="font-serif-cn font-bold text-lg text-[#1C1917] tracking-wider">
                                {surname}
                                {locked ? (
                                  <span className="inline-block ml-1 px-1.5 py-0.5 rounded bg-[#EFEAD8] text-[#B8863B] text-xs align-middle">
                                    {item.chars.length === 1 ? '●' : '● ●'}
                                  </span>
                                ) : (
                                  item.givenName
                                )}
                              </div>
                            </div>

                            <div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#C83C23]/10 text-[#C83C23]">
                                  {item.sourceType}
                                </span>
                                <span className="px-1.5 py-0.5 rounded text-[10px] bg-[#EFEAD8] text-[#57534E]">
                                  五行：{item.chars.map((c) => c.wuxing).join('·')}
                                </span>
                              </div>
                              <p className="font-serif-cn text-xs text-[#1C1917] mt-1.5 line-clamp-1">
                                {locked
                                  ? `出自${item.sourceTitle} · 点击揭晓全名`
                                  : `「${item.quote}」`}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-col items-end shrink-0">
                            <span className="text-xs font-mono-num font-bold text-[#C83C23]">
                              {item.score}分
                            </span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (locked) {
                                  handleRequestNamingGenerate();
                                } else {
                                  handleJumpToSignature(`${surname}${item.givenName}`);
                                }
                              }}
                              className="mt-2 px-2 py-1 rounded-lg bg-[#C83C23]/12 hover:bg-[#C83C23] hover:text-white text-[10px] text-[#C83C23] font-medium flex items-center gap-1 transition-colors"
                            >
                              {locked ? (
                                <>
                                  <Sparkles className="w-2.5 h-2.5" />
                                  揭晓详情
                                </>
                              ) : (
                                <>
                                  <Feather className="w-2.5 h-2.5" />
                                  试签
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* ==================== TAB 2: SMART NAMING ENGINE (智能起名) ==================== */}
            {activeTab === 'naming' && (
              <>
                {/* Top 3-in-1 Sub-Mode Switcher: 古籍起名 | 姓名打分 | 中文取英文名 */}
                <div className="grid grid-cols-3 bg-[#EFEAD8]/90 p-1 rounded-2xl border border-[#B8863B]/25 shadow-2xs">
                  {[
                    { id: 'cn_naming', label: '诗典起名', icon: BookOpen },
                    { id: 'name_score', label: '姓名打分', icon: Scale },
                    { id: 'en_naming', label: '取英文名', icon: Globe },
                  ].map((mode) => {
                    const Icon = mode.icon;
                    const active = namingSubMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        onClick={() =>
                          setNamingSubMode(
                            mode.id as 'cn_naming' | 'name_score' | 'en_naming'
                          )
                        }
                        className={`py-2 px-2 rounded-xl text-xs font-serif-cn font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          active
                            ? 'bg-[#1C1917] text-[#E5B869] shadow-xs'
                            : 'text-[#57534E] hover:text-[#1C1917]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{mode.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* ==================== SUB-MODE A: POETIC CHINESE NAMING (诗典起名) ==================== */}
                {namingSubMode === 'cn_naming' && (
                  <>
                    {/* Parameter Configuration Card */}
                <div className="bg-[#FFFCF7] rounded-2xl p-3.5 gold-hairline space-y-3">
                  {/* Row 1: Surname Input + Quick Surname Pills */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-[#1C1917] flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-[#C83C23]" />
                        第一步：设定姓氏与性别倾向
                      </label>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#EFEAD8] text-[#57534E]">
                        古籍八字推演
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center bg-[#F8F5EE] rounded-xl border border-[#B8863B]/30 px-2.5 py-1.5 w-28">
                        <span className="text-[11px] text-[#78716C] mr-1.5">姓氏</span>
                        <input
                          type="text"
                          maxLength={2}
                          value={surname}
                          onChange={(e) => setSurname(e.target.value || '林')}
                          className="w-full font-serif-cn font-bold text-sm text-[#1C1917] bg-transparent focus:outline-none text-center"
                        />
                      </div>

                      {/* Gender Segmented Pill */}
                      <div className="flex-1 grid grid-cols-3 bg-[#EFEAD8]/75 p-1 rounded-xl text-xs">
                        {[
                          { id: 'all', label: '皆宜' },
                          { id: 'girl', label: '女宝雅名' },
                          { id: 'boy', label: '男宝朗名' },
                        ].map((g) => (
                          <button
                            key={g.id}
                            onClick={() => setGenderFilter(g.id as 'all' | 'girl' | 'boy')}
                            className={`py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                              genderFilter === g.id
                                ? 'bg-[#FFFCF7] text-[#C83C23] shadow-2xs'
                                : 'text-[#57534E]'
                            }`}
                          >
                            {g.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Quick Surname Selector */}
                    <div className="flex items-center gap-1.5 mt-2 overflow-x-auto no-scrollbar">
                      <span className="text-[10px] text-[#78716C] shrink-0">百家常见姓：</span>
                      {QUICK_SURNAMES.map((s) => (
                        <button
                          key={s}
                          onClick={() => setSurname(s)}
                          className={`w-6 h-6 rounded-md text-xs font-serif-cn transition-colors shrink-0 cursor-pointer ${
                            surname === s
                              ? 'bg-[#C83C23] text-white font-bold'
                              : 'bg-[#F8F5EE] text-[#57534E] hover:bg-[#EFEAD8]'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>

                    {/* Row 1.5: Name Character Count Selector (单字名 / 双字名选择) */}
                    <div className="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t border-[#B8863B]/15">
                      <span className="text-xs text-[#57534E] font-medium shrink-0">
                        名字字数
                      </span>
                      <div className="flex-1 grid grid-cols-3 bg-[#EFEAD8]/75 p-1 rounded-xl">
                        {[
                          { id: 'all', label: '字数不限' },
                          { id: 1, label: `单字名 (${cleanSurname}X)` },
                          { id: 2, label: `双字名 (${cleanSurname}XX)` },
                        ].map((lenOpt) => (
                          <button
                            key={String(lenOpt.id)}
                            onClick={() =>
                              setNameLengthFilter(lenOpt.id as 'all' | 1 | 2)
                            }
                            className={`py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                              nameLengthFilter === lenOpt.id
                                ? 'bg-[#1C1917] text-[#E5B869] shadow-2xs'
                                : 'text-[#57534E]'
                            }`}
                          >
                            {lenOpt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Row 2: Birth Solar Term / Bazi Preference */}
                  <div className="pt-2.5 border-t border-[#B8863B]/15 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#1C1917] font-semibold flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#C83C23]" />
                        第二步：出生日期与时辰（推算八字喜用）
                      </span>
                      <span className="text-[10px] text-[#3D6B5E] font-medium">
                        喜用神：{currentBazi.favorableWuxing.join('·')}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex items-center bg-[#F8F5EE] rounded-xl border border-[#B8863B]/25 px-2.5 py-1.5">
                        <input
                          type="date"
                          value={birthDate}
                          onChange={(e) => setBirthDate(e.target.value)}
                          className="w-full text-xs font-mono-num text-[#1C1917] bg-transparent focus:outline-none"
                        />
                      </div>
                      <select
                        value={shichenId}
                        onChange={(e) => setShichenId(e.target.value)}
                        className="bg-[#F8F5EE] rounded-xl border border-[#B8863B]/25 px-2.5 py-1.5 text-xs text-[#1C1917] focus:outline-none"
                      >
                        {SHICHEN_OPTIONS.map((sc) => (
                          <option key={sc.id} value={sc.id}>
                            {sc.label} ({sc.timeRange}) · {sc.dizhi}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Real-time Bazi Four Pillars Pill */}
                    <div className="p-2 rounded-xl bg-[#F8F5EE] border border-[#B8863B]/20 text-[11px] text-[#57534E] leading-snug">
                      <span className="font-serif-cn font-bold text-[#1C1917]">
                        生辰八字：
                      </span>
                      {currentBazi.ganzhiYear} · {currentBazi.ganzhiMonth} ·{' '}
                      {currentBazi.ganzhiDay} · {currentBazi.shichenLabel}（宜补
                      <strong className="text-[#C83C23]">
                        {currentBazi.favorableWuxing.join('、')}
                      </strong>
                      ）
                    </div>

                    <div className="flex items-center gap-1.5 pt-0.5">
                      {WUXING_LIST.map((wx) => (
                        <button
                          key={wx}
                          onClick={() => setWuxingFilter(wx)}
                          className={`flex-1 py-1 rounded-lg text-[11px] font-medium border transition-all cursor-pointer ${
                            wuxingFilter === wx
                              ? 'bg-[#1C1917] text-[#FAF6EE] border-[#1C1917]'
                              : 'bg-[#F8F5EE] text-[#57534E] border-[#B8863B]/20'
                          }`}
                        >
                          {wx === '不限' ? '五行不限' : `喜${wx}`}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Row 2.5: Desired Personality Trait Tags (期望性格标签，支持多选) */}
                  <div className="pt-2.5 border-t border-[#B8863B]/15 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#1C1917] flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#B8863B]" />
                        第三步：期望性格与气质标签（可多选）
                      </span>
                      <span className="text-[10px] text-[#78716C]">
                        已选 {selectedTraits.length} 项
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5">
                      {PERSONALITY_TRAIT_TAGS.map((item) => {
                        const active = selectedTraits.includes(item.tag);
                        return (
                          <button
                            key={item.tag}
                            onClick={() => toggleTrait(item.tag)}
                            className={`py-1.5 px-1.5 rounded-xl border text-center transition-all cursor-pointer ${
                              active
                                ? 'bg-[#C83C23]/12 border-[#C83C23] text-[#C83C23] font-semibold shadow-2xs'
                                : 'bg-[#F8F5EE] border-[#B8863B]/20 text-[#57534E] hover:border-[#B8863B]'
                            }`}
                          >
                            <div className="text-[11px] leading-tight">{item.tag}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Row 3: Classical Literature Source Filter */}
                  <div className="pt-2 border-t border-[#B8863B]/15">
                    <span className="text-xs text-[#57534E] font-medium block mb-1.5">
                      国学典籍出处
                    </span>
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                      {CLASSIC_SOURCES.map((src) => (
                        <button
                          key={src}
                          onClick={() => setSourceFilter(src)}
                          className={`px-2.5 py-1 rounded-full text-[11px] whitespace-nowrap transition-all cursor-pointer ${
                            sourceFilter === src
                              ? 'bg-[#C83C23] text-white font-medium'
                              : 'bg-[#EFEAD8]/70 text-[#57534E]'
                          }`}
                        >
                          {src}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Row 4: Vibe Intention Chips */}
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
                    <button
                      onClick={() => setSelectedVibe('all')}
                      className={`px-2 py-0.5 rounded-md text-[10px] shrink-0 cursor-pointer ${
                        selectedVibe === 'all'
                          ? 'bg-[#B8863B] text-white'
                          : 'bg-[#F8F5EE] text-[#78716C]'
                      }`}
                    >
                      全部意境
                    </button>
                    {VIBE_TAGS.map((vibe) => (
                      <button
                        key={vibe}
                        onClick={() =>
                          setSelectedVibe((prev) => (prev === vibe ? 'all' : vibe))
                        }
                        className={`px-2 py-0.5 rounded-md text-[10px] shrink-0 cursor-pointer ${
                          selectedVibe === vibe
                            ? 'bg-[#B8863B] text-white'
                            : 'bg-[#F8F5EE] text-[#78716C]'
                        }`}
                      >
                        #{vibe}
                      </button>
                    ))}
                  </div>

                  {/* Primary CTA: Generate Names (Triggers Ad-Gate if locked) */}
                  <div className="pt-2 border-t border-[#B8863B]/15">
                    <button
                      onClick={handleRequestNamingGenerate}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#C83C23] hover:bg-[#B2321B] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                    >
                      {isCurrentNamingUnlocked ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5" />
                          重新推演「{cleanSurname}」氏诗典吉名
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          立即推演「{cleanSurname}」氏诗典吉名
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Generated Name Result Cards */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-medium text-[#57534E]">
                      已推演 <strong className="text-[#C83C23]">{filteredNames.length}</strong> 组诗典吉名
                    </span>
                    <button
                      onClick={() => {
                        setSourceFilter('全部');
                        setWuxingFilter('不限');
                        setSelectedVibe('all');
                        setGenderFilter('all');
                        setNameLengthFilter('all');
                        triggerToast('已重置筛选条件，展示全部典藏吉名');
                      }}
                      className="text-[11px] text-[#B8863B] flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" /> 重置筛选
                    </button>
                  </div>

                  {/* Sticky Ad Unlock Banner when Naming Results are Locked */}
                  {!isCurrentNamingUnlocked && namingHasGenerated && (
                    <div className="bg-gradient-to-r from-[#231F1D] via-[#2F2824] to-[#1D1917] rounded-2xl p-3.5 text-[#FAF6EE] border border-[#E5B869]/40 flex items-center justify-between gap-3 shadow-md">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 text-xs font-serif-cn font-bold text-[#E5B869]">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>「{cleanSurname}」氏 {filteredNames.length} 组高分吉名已生成完毕</span>
                        </div>
                        <p className="text-[11px] text-[#D6CFC7]">
                          典籍训诂与八字五维详批已就绪，点击右侧按钮立即揭晓全部吉名
                        </p>
                      </div>
                      <button
                        onClick={handleRequestNamingGenerate}
                        className="px-3 py-2 rounded-xl bg-[#C83C23] hover:bg-[#B2321B] text-white text-xs font-semibold shrink-0 flex items-center gap-1 shadow-xs cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        立即揭晓
                      </button>
                    </div>
                  )}

                  {filteredNames.map((item) => {
                    const isSaved = savedNameIds.includes(item.id);
                    const fullName = `${surname}${item.givenName}`;
                    const locked = !isCurrentNamingUnlocked;

                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          if (locked) {
                            handleRequestNamingGenerate();
                          } else {
                            setActiveDetailItem(item);
                          }
                        }}
                        className="relative bg-[#FFFCF7] rounded-2xl p-4 gold-hairline shadow-2xs hover:border-[#C83C23]/45 transition-all cursor-pointer overflow-hidden"
                      >
                        {/* Card Top Header */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            {/* Mi-zi-ge Dual Character Display */}
                            <div className="flex items-center gap-1.5">
                              <div className="mizi-grid w-12 h-12 rounded-lg flex flex-col items-center justify-center">
                                <span className="text-[9px] text-[#78716C] font-mono-num leading-none">
                                  {SURNAME_PINYIN_MAP[surname] || 'lín'}
                                </span>
                                <span className="font-serif-cn font-bold text-xl text-[#1C1917] relative z-10">
                                  {surname}
                                </span>
                              </div>
                              {item.chars.map((c, idx) => (
                                <div
                                  key={idx}
                                  className="mizi-grid w-12 h-12 rounded-lg flex flex-col items-center justify-center"
                                >
                                  <span className="text-[9px] text-[#78716C] font-mono-num leading-none">
                                    {locked ? '***' : c.pinyin}
                                  </span>
                                  <span
                                    className={`font-serif-cn font-bold text-xl text-[#1C1917] relative z-10 ${
                                      locked ? 'blur-[6px] select-none opacity-45' : ''
                                    }`}
                                  >
                                    {c.char}
                                  </span>
                                  {locked && (
                                    <Lock className="w-3.5 h-3.5 text-[#C83C23] absolute z-20" />
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Score Seal */}
                          <div className="flex flex-col items-end">
                            <div className="px-2 py-0.5 rounded-md bg-[#C83C23]/10 border border-[#C83C23]/25 text-[#C83C23] font-mono-num text-xs font-bold">
                              {item.score} 分
                            </div>
                            <span className="text-[10px] text-[#78716C] mt-1">
                              {item.chars.length === 1 ? '单字名' : '双字名'} · 五行
                              {item.chars.map((c) => c.wuxing).join('')} | 共
                              {item.chars.reduce((s, c) => s + c.strokes, 0)}画
                            </span>
                          </div>
                        </div>

                        {/* Classical Quote Box */}
                        <div className="mt-3 p-2.5 rounded-xl bg-[#F8F5EE] border-l-2 border-[#B8863B]">
                          <p
                            className={`font-serif-cn text-xs text-[#1C1917] ${
                              locked ? 'blur-[4px] select-none' : ''
                            }`}
                          >
                            「{item.quote}」
                          </p>
                          <p className="text-[10px] text-[#78716C] mt-0.5">
                            出处：{item.sourceTitle}
                          </p>
                        </div>

                        {/* Bottom Tags & Direct Actions */}
                        <div className="mt-3 pt-2.5 border-t border-[#B8863B]/15 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1 flex-wrap">
                            {(item.traits || []).slice(0, 2).map((tr) => (
                              <span
                                key={tr}
                                className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                                  selectedTraits.includes(tr)
                                    ? 'bg-[#C83C23]/12 text-[#C83C23]'
                                    : 'bg-[#EFEAD8]/75 text-[#57534E]'
                                }`}
                              >
                                #{tr}
                              </span>
                            ))}
                            {item.vibes.map((v) => (
                              <span
                                key={v}
                                className="px-2 py-0.5 rounded-full bg-[#EFEAD8]/75 text-[#57534E] text-[10px]"
                              >
                                {v}
                              </span>
                            ))}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {locked ? (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRequestNamingGenerate();
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-[#C83C23] hover:bg-[#B2321B] text-white text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer"
                              >
                                <Sparkles className="w-3 h-3" />
                                揭晓此名
                              </button>
                            ) : (
                              <>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleToggleSaveName(item);
                                  }}
                                  className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                    isSaved
                                      ? 'bg-[#C83C23]/10 border-[#C83C23] text-[#C83C23]'
                                      : 'bg-[#F8F5EE] border-[#B8863B]/25 text-[#78716C]'
                                  }`}
                                  title="收藏名帖"
                                >
                                  <Heart
                                    className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#C83C23]' : ''}`}
                                  />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleJumpToSignature(fullName);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-[#1C1917] hover:bg-[#C83C23] text-[#FAF6EE] text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer"
                                >
                                  <Feather className="w-3 h-3" />
                                  生成艺术签
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                  </>
                )}

                {/* ==================== SUB-MODE B: USER NAME SCORING & BAZI EVALUATION (姓名综合测算打分) ==================== */}
                {namingSubMode === 'name_score' && (
                  <>
                    <div className="bg-[#FFFCF7] rounded-2xl p-3.5 gold-hairline space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-[#1C1917] flex items-center gap-1.5">
                          <Scale className="w-3.5 h-3.5 text-[#C83C23]" />
                          输入已有名字 · 结合性别与生辰八字综合打分
                        </label>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#EFEAD8] text-[#57534E]">
                          五维命理详批
                        </span>
                      </div>

                      {/* Name + Gender Row */}
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          maxLength={4}
                          value={scoreNameInput}
                          onChange={(e) => setScoreNameInput(e.target.value)}
                          placeholder="输入2-4字姓名，如：林疏影"
                          className="flex-1 px-3 py-2 rounded-xl bg-[#F8F5EE] border border-[#B8863B]/35 font-serif-cn font-bold text-sm text-[#1C1917] focus:outline-none focus:border-[#C83C23]"
                        />
                        <div className="grid grid-cols-2 bg-[#EFEAD8]/80 p-1 rounded-xl text-xs shrink-0">
                          {[
                            { id: 'girl', label: '女生' },
                            { id: 'boy', label: '男生' },
                          ].map((g) => (
                            <button
                              key={g.id}
                              onClick={() =>
                                setGenderFilter(g.id as 'girl' | 'boy')
                              }
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer ${
                                genderFilter === g.id
                                  ? 'bg-[#FFFCF7] text-[#C83C23] shadow-2xs'
                                  : 'text-[#57534E]'
                              }`}
                            >
                              {g.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Birthday + Shichen Row */}
                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex items-center bg-[#F8F5EE] rounded-xl border border-[#B8863B]/25 px-2.5 py-1.5">
                          <input
                            type="date"
                            value={birthDate}
                            onChange={(e) => setBirthDate(e.target.value)}
                            className="w-full text-xs font-mono-num text-[#1C1917] bg-transparent focus:outline-none"
                          />
                        </div>
                        <select
                          value={shichenId}
                          onChange={(e) => setShichenId(e.target.value)}
                          className="bg-[#F8F5EE] rounded-xl border border-[#B8863B]/25 px-2.5 py-1.5 text-xs text-[#1C1917] focus:outline-none"
                        >
                          {SHICHEN_OPTIONS.map((sc) => (
                            <option key={sc.id} value={sc.id}>
                              {sc.label} ({sc.timeRange}) · {sc.dizhi}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Desired Traits Row */}
                      <div>
                        <span className="text-[11px] text-[#57534E] block mb-1.5">
                          期望性格方向（用于评测名字潜移默化的性格契合度）：
                        </span>
                        <div className="grid grid-cols-4 gap-1.5">
                          {PERSONALITY_TRAIT_TAGS.map((item) => {
                            const active = selectedTraits.includes(item.tag);
                            return (
                              <button
                                key={item.tag}
                                onClick={() => toggleTrait(item.tag)}
                                className={`py-1 px-1 rounded-lg border text-[11px] cursor-pointer ${
                                  active
                                    ? 'bg-[#C83C23]/12 border-[#C83C23] text-[#C83C23] font-semibold'
                                    : 'bg-[#F8F5EE] border-[#B8863B]/20 text-[#57534E]'
                                }`}
                              >
                                {item.tag}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <button
                        onClick={handleRequestScoreGenerate}
                        className="w-full py-2.5 px-4 rounded-xl bg-[#C83C23] hover:bg-[#B2321B] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        {isCurrentScoreUnlocked
                          ? `重新测算「${cleanScoreName}」八字综合得分`
                          : `开始综合测算「${cleanScoreName}」`}
                      </button>
                    </div>

                    {/* Score Result Report Card (Locked or Unlocked) */}
                    <div className="relative bg-[#FFFCF7] rounded-2xl p-4 gold-hairline space-y-3.5 overflow-hidden">
                      {/* Top Score Header (Always visible as a teaser!) */}
                      <div className="flex items-center justify-between border-b border-[#B8863B]/15 pb-3">
                        <div>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-[#C83C23]/10 text-[#C83C23] font-medium">
                            {currentScoreReport.gradeLabel}
                          </span>
                          <h3 className="font-serif-cn font-bold text-xl text-[#1C1917] mt-1">
                            「{currentScoreReport.fullName}」综合测评报告
                          </h3>
                          <p className="text-[11px] text-[#78716C] mt-0.5">
                            八字：{currentScoreReport.baziInfo.ganzhiYear} ·{' '}
                            {currentScoreReport.baziInfo.ganzhiMonth} ·{' '}
                            {currentScoreReport.baziInfo.ganzhiDay} ·{' '}
                            {currentScoreReport.baziInfo.shichenLabel}
                          </p>
                        </div>

                        <div className="w-16 h-16 rounded-2xl bg-[#C83C23] text-[#FAF6EE] flex flex-col items-center justify-center shadow-sm shrink-0">
                          <span className="font-mono-num font-bold text-2xl leading-none">
                            {currentScoreReport.totalScore}
                          </span>
                          <span className="text-[10px] opacity-90 mt-0.5">综合分</span>
                        </div>
                      </div>

                      {/* Detailed 5-Dimension & Character Analysis (Blurred if locked) */}
                      <div
                        className={`space-y-3 transition-all duration-500 ${
                          !isCurrentScoreUnlocked
                            ? 'blur-[7px] select-none pointer-events-none opacity-40'
                            : ''
                        }`}
                      >
                        {/* 5-Dimension Progress Bars */}
                        <div className="space-y-2">
                          {[
                            {
                              label: '生辰八字契合',
                              val: currentScoreReport.dimensions.baziMatch,
                            },
                            {
                              label: '音律平仄声调',
                              val: currentScoreReport.dimensions.phonetics,
                            },
                            {
                              label: '字形间架结构',
                              val: currentScoreReport.dimensions.structure,
                            },
                            {
                              label: '典籍文化意蕴',
                              val: currentScoreReport.dimensions.culturalDepth,
                            },
                            {
                              label: '期望性格共鸣',
                              val: currentScoreReport.dimensions.traitResonance,
                            },
                          ].map((d) => (
                            <div key={d.label} className="flex items-center gap-2 text-xs">
                              <span className="w-24 text-[#57534E] shrink-0">
                                {d.label}
                              </span>
                              <div className="flex-1 h-2 rounded-full bg-[#EFEAD8] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-[#B8863B] to-[#C83C23]"
                                  style={{ width: `${d.val}%` }}
                                />
                              </div>
                              <span className="w-8 text-right font-mono-num font-semibold text-[#1C1917]">
                                {d.val}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Bazi & Overall Verdict */}
                        <div className="p-3 rounded-xl bg-[#F8F5EE] border-l-2 border-[#C83C23] space-y-1.5 text-xs text-[#57534E]">
                          <p className="text-[#1C1917] font-medium">
                            {currentScoreReport.baziInfo.summary}
                          </p>
                          <p className="leading-relaxed">
                            {currentScoreReport.overallVerdict}
                          </p>
                        </div>

                        {/* Character-by-character Breakdown */}
                        <div className="space-y-1.5">
                          {currentScoreReport.charBreakdown.map((cb, idx) => (
                            <div
                              key={idx}
                              className="p-2.5 rounded-xl bg-[#F8F5EE] flex items-start gap-2.5 text-xs"
                            >
                              <span className="w-7 h-7 rounded-lg bg-[#1C1917] text-[#E5B869] font-serif-cn font-bold flex items-center justify-center shrink-0">
                                {cb.char}
                              </span>
                              <div>
                                <div className="text-[11px] font-semibold text-[#1C1917]">
                                  五行属{cb.wuxing} · {cb.strokes}画
                                </div>
                                <p className="text-[11px] text-[#57534E] mt-0.5">
                                  {cb.comment}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>

                        <button
                          onClick={() =>
                            handleJumpToSignature(currentScoreReport.fullName)
                          }
                          className="w-full py-2.5 rounded-xl bg-[#1C1917] hover:bg-[#C83C23] text-[#FAF6EE] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Feather className="w-3.5 h-3.5" />
                          为「{currentScoreReport.fullName}」定制专属艺术签
                        </button>
                      </div>

                      {/* Locked Overlay for Score Report */}
                      {!isCurrentScoreUnlocked && (
                        <div className="absolute inset-x-0 bottom-0 top-[88px] z-20 flex flex-col items-center justify-center p-4 bg-black/20 backdrop-blur-[3px]">
                          <div className="p-4 rounded-2xl bg-[#1C1917]/95 border border-[#E5B869]/40 text-[#FAF6EE] text-center max-w-[270px] space-y-2.5 shadow-xl">
                            <div className="flex items-center justify-center gap-1.5 text-xs font-serif-cn font-bold text-[#E5B869]">
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>
                                「{currentScoreReport.fullName}」得分为{' '}
                                {currentScoreReport.totalScore} 分！
                              </span>
                            </div>
                            <p className="text-[11px] text-[#D6CFC7] leading-relaxed">
                              生辰八字契合度、音律字形五维评分与逐字训诂详批已推演完成。
                            </p>
                            <button
                              onClick={handleRequestScoreGenerate}
                              className="w-full py-2 px-3 rounded-xl bg-[#C83C23] hover:bg-[#B2321B] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              立即查看完整测评报告
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* ==================== SUB-MODE C: CHINESE-TO-ENGLISH NAMING (根据中文名取英文名) ==================== */}
                {namingSubMode === 'en_naming' && (
                  <>
                    <div className="bg-[#FFFCF7] rounded-2xl p-3.5 gold-hairline space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-[#1C1917] flex items-center gap-1.5">
                          <Globe className="w-3.5 h-3.5 text-[#C83C23]" />
                          输入中文名 · 定制谐音共鸣与意境同源英文名
                        </label>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#EFEAD8] text-[#57534E]">
                          中英声韵定制
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          maxLength={4}
                          value={enChineseInput}
                          onChange={(e) => setEnChineseInput(e.target.value)}
                          placeholder="输入中文名，如：林疏影 / 云谦"
                          className="flex-1 px-3 py-2 rounded-xl bg-[#F8F5EE] border border-[#B8863B]/35 font-serif-cn font-bold text-sm text-[#1C1917] focus:outline-none focus:border-[#C83C23]"
                        />
                        <div className="grid grid-cols-3 bg-[#EFEAD8]/80 p-1 rounded-xl text-xs shrink-0">
                          {[
                            { id: 'all', label: '不限' },
                            { id: 'girl', label: '女生' },
                            { id: 'boy', label: '男生' },
                          ].map((g) => (
                            <button
                              key={g.id}
                              onClick={() =>
                                setGenderFilter(g.id as 'all' | 'girl' | 'boy')
                              }
                              className={`px-2 py-1 rounded-lg text-[11px] font-medium cursor-pointer ${
                                genderFilter === g.id
                                  ? 'bg-[#FFFCF7] text-[#C83C23] shadow-2xs'
                                  : 'text-[#57534E]'
                              }`}
                            >
                              {g.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Desired Traits for English Name */}
                      <div>
                        <span className="text-[11px] text-[#57534E] block mb-1.5">
                          期望英文名传递的气质标签（可多选）：
                        </span>
                        <div className="grid grid-cols-4 gap-1.5">
                          {PERSONALITY_TRAIT_TAGS.map((item) => {
                            const active = selectedTraits.includes(item.tag);
                            return (
                              <button
                                key={item.tag}
                                onClick={() => toggleTrait(item.tag)}
                                className={`py-1 px-1 rounded-lg border text-[11px] cursor-pointer ${
                                  active
                                    ? 'bg-[#C83C23]/12 border-[#C83C23] text-[#C83C23] font-semibold'
                                    : 'bg-[#F8F5EE] border-[#B8863B]/20 text-[#57534E]'
                                }`}
                              >
                                {item.tag}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <button
                        onClick={handleRequestEnglishGenerate}
                        className="w-full py-2.5 px-4 rounded-xl bg-[#C83C23] hover:bg-[#B2321B] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        {isCurrentEnUnlocked
                          ? `重新匹配「${cleanEnChinese}」专属英文名`
                          : `根据「${cleanEnChinese}」定制专属英文名`}
                      </button>
                    </div>

                    {/* English Name Recommendations List */}
                    <div className="space-y-2.5">
                      {!isCurrentEnUnlocked && (
                        <div className="bg-gradient-to-r from-[#231F1D] via-[#2F2824] to-[#1D1917] rounded-2xl p-3.5 text-[#FAF6EE] border border-[#E5B869]/40 flex items-center justify-between gap-3 shadow-md">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5 text-xs font-serif-cn font-bold text-[#E5B869]">
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>
                                已为「{cleanEnChinese}」匹配 {currentEnglishList.length} 组高阶英文名
                              </span>
                            </div>
                            <p className="text-[11px] text-[#D6CFC7]">
                              包含谐音共鸣、意境同源、拉丁词源音标与欧美印象评分
                            </p>
                          </div>
                          <button
                            onClick={handleRequestEnglishGenerate}
                            className="px-3 py-2 rounded-xl bg-[#C83C23] hover:bg-[#B2321B] text-white text-xs font-semibold shrink-0 flex items-center gap-1 cursor-pointer"
                          >
                            <Sparkles className="w-3 h-3" />
                            立即揭晓
                          </button>
                        </div>
                      )}

                      {currentEnglishList.map((enItem) => {
                        const locked = !isCurrentEnUnlocked;
                        return (
                          <div
                            key={enItem.id}
                            onClick={() => {
                              if (locked) handleRequestEnglishGenerate();
                            }}
                            className="bg-[#FFFCF7] rounded-2xl p-4 gold-hairline space-y-2.5 cursor-pointer hover:border-[#C83C23]/40 transition-all"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`font-serif-cn font-bold text-xl text-[#1C1917] ${
                                      locked ? 'blur-[6px] select-none' : ''
                                    }`}
                                  >
                                    {locked ? 'S*****e' : enItem.englishName}
                                  </span>
                                  <span className="text-xs font-mono-num text-[#78716C]">
                                    {locked ? '/*****/' : enItem.ipa}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#C83C23]/10 text-[#C83C23]">
                                    {enItem.matchType}
                                  </span>
                                </div>
                                <p className="text-[11px] text-[#78716C] mt-0.5">
                                  词源出处：{enItem.origin}
                                </p>
                              </div>

                              <div className="px-2 py-0.5 rounded-md bg-[#EFEAD8] text-[#1C1917] font-mono-num text-xs font-bold shrink-0">
                                印象分 {enItem.impressionScore}
                              </div>
                            </div>

                            <div className="p-2.5 rounded-xl bg-[#F8F5EE] border-l-2 border-[#B8863B] space-y-1 text-xs">
                              <p
                                className={`text-[#1C1917] font-medium ${
                                  locked ? 'blur-[4px] select-none' : ''
                                }`}
                              >
                                寓意：{enItem.meaning}
                              </p>
                              <p
                                className={`text-[11px] text-[#57534E] leading-relaxed ${
                                  locked ? 'blur-[4px] select-none' : ''
                                }`}
                              >
                                {enItem.chineseConnection}
                              </p>
                            </div>

                            <div className="flex items-center justify-between pt-1">
                              <div className="flex items-center gap-1 flex-wrap">
                                {enItem.traits.map((tr) => (
                                  <span
                                    key={tr}
                                    className={`px-2 py-0.5 rounded-full text-[10px] ${
                                      selectedTraits.includes(tr)
                                        ? 'bg-[#C83C23]/12 text-[#C83C23] font-medium'
                                        : 'bg-[#EFEAD8]/75 text-[#57534E]'
                                    }`}
                                  >
                                    #{tr}
                                  </span>
                                ))}
                              </div>

                              {locked && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRequestEnglishGenerate();
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-[#C83C23] text-white text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                                >
                                  <Sparkles className="w-3 h-3" />
                                  揭晓此英文名
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </>
            )}

            {/* ==================== TAB 3: ARTISTIC SIGNATURE STUDIO (艺术签工坊) ==================== */}
            {activeTab === 'signature' && (
              <>
                {/* 1. Name Input & Explicit Generate Button (Requires Ad to Reveal) */}
                <div className="bg-[#FFFCF7] rounded-2xl p-3.5 gold-hairline space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-[#1C1917] flex items-center gap-1.5">
                      <Wand2 className="w-3.5 h-3.5 text-[#C83C23]" />
                      输入姓名 · 定制8大流派名家手写艺术签
                    </label>
                    <button
                      onClick={() => {
                        if (isVip) {
                          triggerToast('您已是字生字灭尊享 VIP 会员');
                        } else {
                          handleRequestTutorialUnlock();
                        }
                      }}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1 cursor-pointer ${
                        isVip
                          ? 'bg-[#1C1917] text-[#E5B869]'
                          : 'bg-[#231F1D] text-[#E5B869] hover:opacity-90'
                      }`}
                    >
                      <Crown className="w-3 h-3 text-[#E5B869]" />
                      <span>{isVip ? '尊享VIP会员' : '尊享VIP私教'}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={4}
                      value={sigNameInput}
                      onChange={(e) => {
                        setSigNameInput(e.target.value);
                        setSigHasClickedGenerate(false);
                      }}
                      placeholder="请输入2-4字中文姓名"
                      className="flex-1 px-3.5 py-2 rounded-xl bg-[#F8F5EE] border border-[#B8863B]/35 font-serif-cn font-bold text-base text-[#1C1917] tracking-widest focus:outline-none focus:border-[#C83C23]"
                    />
                    <button
                      onClick={() => handleRequestSignatureGenerate()}
                      className="px-3.5 py-2.5 rounded-xl bg-[#C83C23] hover:bg-[#B2321B] text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 shadow-xs transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {isCurrentSigUnlocked ? '重新挥毫' : '生成艺术签'}
                    </button>
                  </div>

                  {/* Quick preset names */}
                  <div className="flex items-center gap-1.5 pt-0.5">
                    <span className="text-[10px] text-[#78716C]">快捷试名：</span>
                    {['林疏影', '苏云谦', '顾星河', '沈清嘉'].map((preset) => {
                      const presetUnlocked = unlockedSigNames.includes(preset);
                      return (
                        <button
                          key={preset}
                          onClick={() => {
                            setSigNameInput(preset);
                            setSigHasClickedGenerate(true);
                            if (presetUnlocked) {
                              setReplayKey((k) => k + 1);
                            }
                          }}
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-serif-cn border transition-all flex items-center gap-1 cursor-pointer ${
                            sigNameInput === preset
                              ? 'bg-[#1C1917] text-[#FAF6EE] border-[#1C1917]'
                              : 'bg-[#F8F5EE] text-[#57534E] border-[#B8863B]/20'
                          }`}
                        >
                          <span>{preset}</span>
                          {presetUnlocked ? (
                            <LockOpen className="w-2.5 h-2.5 text-[#E5B869]" />
                          ) : (
                            <Lock className="w-2.5 h-2.5 opacity-60" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Interactive Master Calligraphic Canvas */}
                <SignatureCanvasPreview
                  name={sigNameInput}
                  styleConfig={currentStyleConfig}
                  paperConfig={currentPaperConfig}
                  inkColor={selectedInk}
                  strokeThickness={strokeThickness}
                  showSeal={showSeal}
                  sealStyle={sealStyle}
                  replayKey={replayKey}
                  isLocked={!isCurrentSigUnlocked}
                  hasClickedGenerate={sigHasClickedGenerate}
                  onRequestUnlock={() => handleRequestSignatureGenerate()}
                  isTutorialUnlocked={isCurrentTutorialUnlocked}
                  isVip={isVip}
                  onRequestTutorialUnlock={handleRequestTutorialUnlock}
                  playbackSpeed={playbackSpeed}
                  onSpeedChange={(spd) => setPlaybackSpeed(spd)}
                  showTracingGuide={showTracingGuide}
                  onToggleTracingGuide={() => setShowTracingGuide((v) => !v)}
                />

                {/* 3. Eight Master Signature Styles Grid Selector */}
                <div className="bg-[#FFFCF7] rounded-2xl p-3.5 gold-hairline space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#1C1917] flex items-center gap-1.5">
                      <Feather className="w-3.5 h-3.5 text-[#B8863B]" />
                      选择艺术签流派（8大名家手写风骨）
                    </span>
                    <span className="text-[10px] text-[#78716C]">
                      {currentStyleConfig.suitableFor}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {SIGNATURE_STYLES.map((st) => {
                      const isSelected = st.id === selectedStyleId;
                      return (
                        <button
                          key={st.id}
                          onClick={() => {
                            setSelectedStyleId(st.id);
                            setReplayKey((k) => k + 1);
                          }}
                          className={`p-2.5 rounded-xl border text-left transition-all relative overflow-hidden cursor-pointer ${
                            isSelected
                              ? 'bg-[#1C1917] text-[#FAF6EE] border-[#1C1917] shadow-xs'
                              : 'bg-[#F8F5EE] text-[#1C1917] border-[#B8863B]/20 hover:border-[#B8863B]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-serif-cn font-bold">
                              {st.name}
                            </span>
                            <span
                              className={`text-[9px] px-1.5 py-0.5 rounded ${
                                isSelected
                                  ? 'bg-[#C83C23] text-white'
                                  : 'bg-[#EFEAD8] text-[#78716C]'
                              }`}
                            >
                              {st.tag}
                            </span>
                          </div>
                          <p
                            className={`text-[10px] mt-0.5 truncate ${
                              isSelected ? 'text-[#E5B869]' : 'text-[#78716C]'
                            }`}
                          >
                            {st.subtitle}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 4. Paper Texture, Ink Color, Stroke Weight & Seal Controls */}
                <div className="bg-[#FFFCF7] rounded-2xl p-3.5 gold-hairline space-y-3">
                  {/* Paper Theme Switcher */}
                  <div>
                    <span className="text-xs font-semibold text-[#1C1917] flex items-center gap-1.5 mb-2">
                      <Palette className="w-3.5 h-3.5 text-[#C83C23]" />
                      装裱笺纸与墨色浓淡
                    </span>
                    <div className="grid grid-cols-4 gap-2">
                      {PAPER_THEMES.map((paper) => {
                        const active = paper.id === selectedPaperId;
                        return (
                          <button
                            key={paper.id}
                            onClick={() => {
                              setSelectedPaperId(paper.id);
                              if (paper.id === 'xuanhei') {
                                setSelectedInk('liujin');
                              }
                            }}
                            className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                              active
                                ? 'border-[#C83C23] ring-1 ring-[#C83C23]/40'
                                : 'border-[#B8863B]/25'
                            }`}
                            style={{ backgroundColor: paper.bgHex }}
                          >
                            <span
                              className="block text-[11px] font-serif-cn font-bold"
                              style={{
                                color: paper.id === 'xuanhei' ? '#F3E7D3' : '#1C1917',
                              }}
                            >
                              {paper.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Ink Color & Seal Toggle */}
                  <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#B8863B]/15">
                    <div>
                      <span className="text-[11px] text-[#57534E] block mb-1.5">
                        传统墨色
                      </span>
                      <div className="flex items-center gap-1.5">
                        {(
                          [
                            { id: 'nongmo', label: '松烟墨', dot: '#191716' },
                            { id: 'liujin', label: '泥金', dot: '#C69343' },
                            { id: 'zhusha', label: '朱砂', dot: '#B9341D' },
                          ] as { id: InkColorId; label: string; dot: string }[]
                        ).map((ink) => (
                          <button
                            key={ink.id}
                            onClick={() => setSelectedInk(ink.id)}
                            className={`flex-1 py-1.5 px-1.5 rounded-lg border text-[11px] flex items-center justify-center gap-1 cursor-pointer ${
                              selectedInk === ink.id
                                ? 'bg-[#EFEAD8] border-[#1C1917] font-semibold text-[#1C1917]'
                                : 'bg-[#F8F5EE] border-transparent text-[#57534E]'
                            }`}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: ink.dot }}
                            />
                            {ink.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Cinnabar Seal Control */}
                    <div>
                      <span className="text-[11px] text-[#57534E] block mb-1.5">
                        朱砂私印落款
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setShowSeal((s) => !s)}
                          className={`flex-1 py-1.5 px-2 rounded-lg border text-[11px] flex items-center justify-center gap-1 cursor-pointer ${
                            showSeal
                              ? 'bg-[#C83C23]/12 border-[#C83C23] text-[#C83C23] font-medium'
                              : 'bg-[#F8F5EE] border-[#B8863B]/20 text-[#78716C]'
                          }`}
                        >
                          <Stamp className="w-3 h-3" />
                          {showSeal ? '已钤印' : '无印章'}
                        </button>
                        {showSeal && (
                          <button
                            onClick={() =>
                              setSealStyle((prev) => (prev === 'yin' ? 'yang' : 'yin'))
                            }
                            className="py-1.5 px-2 rounded-lg bg-[#F8F5EE] border border-[#B8863B]/25 text-[11px] text-[#57534E] cursor-pointer"
                          >
                            {sealStyle === 'yin' ? '阴刻白文' : '阳刻朱文'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Brush Stroke Weight Slider */}
                  <div className="pt-2 border-t border-[#B8863B]/15 flex items-center gap-3">
                    <span className="text-[11px] text-[#57534E] flex items-center gap-1 shrink-0">
                      <Sliders className="w-3 h-3 text-[#B8863B]" />
                      笔锋粗细
                    </span>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      step={1}
                      value={strokeThickness}
                      onChange={(e) => setStrokeThickness(Number(e.target.value))}
                      className="flex-1 accent-[#C83C23] h-1.5 bg-[#EFEAD8] rounded-lg cursor-pointer"
                    />
                    <span className="text-[11px] font-mono-num text-[#78716C] w-12 text-right">
                      {strokeThickness === 1 && '瘦金纤细'}
                      {strokeThickness === 2 && '清秀挺拔'}
                      {strokeThickness === 3 && '骨肉停匀'}
                      {strokeThickness === 4 && '丰润饱满'}
                      {strokeThickness === 5 && '重墨苍劲'}
                    </span>
                  </div>
                </div>

                {/* 5. Export & Collect Bar */}
                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    onClick={handleSaveCurrentSignature}
                    className="px-4 py-3 rounded-xl bg-[#FFFCF7] border border-[#B8863B]/40 text-xs font-medium text-[#1C1917] flex items-center gap-1.5 hover:bg-[#EFEAD8] transition-colors cursor-pointer"
                  >
                    <Bookmark className="w-4 h-4 text-[#B8863B]" />
                    收入名册
                  </button>
                  <button
                    onClick={handleDownloadSignaturePoster}
                    className="flex-1 py-3 px-4 rounded-xl bg-[#C83C23] hover:bg-[#B2321B] text-white text-xs font-medium flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    {isCurrentSigUnlocked ? (
                      <>
                        <Download className="w-4 h-4" />
                        保存无水印高清原图 (PNG)
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4" />
                        保存无水印高清原图 (PNG)
                      </>
                    )}
                  </button>
                </div>
              </>
            )}

            {/* ==================== TAB 4: SAVED COLLECTION (雅集名册) ==================== */}
            {activeTab === 'collection' && (
              <>
                {/* Top Summary Banner */}
                <div className="bg-gradient-to-r from-[#231F1D] to-[#332C28] rounded-2xl p-4 text-[#FAF6EE] flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase tracking-widest text-[#E5B869]">
                      私人起名与签章案头
                    </span>
                    <h2 className="font-serif-cn font-bold text-base mt-0.5">
                      已典藏 {savedNameObjects.length} 组吉名 · {savedSignatures.length} 幅艺术签
                    </h2>
                  </div>
                  <button
                    onClick={() => triggerToast('已生成微信好友对比投票卡')}
                    className="px-3 py-1.5 rounded-xl bg-[#B8863B] text-[#181615] text-xs font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    亲友投票
                  </button>
                </div>

                {/* Section 1: Saved Poetic Names */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="font-serif-cn font-bold text-sm text-[#1C1917] flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-[#C83C23]" />
                      收藏的备选佳名 ({savedNameObjects.length})
                    </h3>
                    <button
                      onClick={() => setActiveTab('naming')}
                      className="text-[11px] text-[#C83C23] cursor-pointer"
                    >
                      + 继续寻名
                    </button>
                  </div>

                  {savedNameObjects.length === 0 ? (
                    <div className="bg-[#FFFCF7] rounded-2xl p-6 text-center gold-hairline">
                      <p className="text-xs text-[#78716C]">
                        名册暂空，去「智能起名」挑选心仪的诗典名字吧
                      </p>
                    </div>
                  ) : (
                    savedNameObjects.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => setActiveDetailItem(item)}
                        className="bg-[#FFFCF7] rounded-2xl p-3.5 gold-hairline flex items-center justify-between cursor-pointer hover:border-[#C83C23]/40 transition-all"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-serif-cn font-bold text-base text-[#1C1917]">
                              {surname}
                              {item.givenName}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#C83C23]/10 text-[#C83C23]">
                              {item.sourceType} · {item.score}分
                            </span>
                          </div>
                          <p className="text-[11px] text-[#57534E] mt-1 line-clamp-1">
                            「{item.quote}」
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleJumpToSignature(`${surname}${item.givenName}`);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-[#EFEAD8] text-[#1C1917] text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                          >
                            <Feather className="w-3 h-3 text-[#C83C23]" />
                            配签名
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleSaveName(item);
                            }}
                            className="p-1.5 rounded-lg text-[#78716C] hover:text-[#C83C23] cursor-pointer"
                            title="移除"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Section 2: Saved Artistic Signatures */}
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="font-serif-cn font-bold text-sm text-[#1C1917] flex items-center gap-1.5">
                      <Feather className="w-3.5 h-3.5 text-[#B8863B]" />
                      装裱典藏的艺术签 ({savedSignatures.length})
                    </h3>
                    <button
                      onClick={() => setActiveTab('signature')}
                      className="text-[11px] text-[#C83C23] cursor-pointer"
                    >
                      + 新建签名
                    </button>
                  </div>

                  {savedSignatures.map((sig) => {
                    const st =
                      SIGNATURE_STYLES.find((s) => s.id === sig.styleId) ||
                      SIGNATURE_STYLES[0];
                    const paper =
                      PAPER_THEMES.find((p) => p.id === sig.paperId) ||
                      PAPER_THEMES[0];
                    return (
                      <div
                        key={sig.id}
                        className="bg-[#FFFCF7] rounded-2xl p-3 gold-hairline space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-serif-cn font-bold text-[#1C1917]">
                            {sig.name} · {sig.styleName}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-[#78716C]">
                              {sig.createdAt}
                            </span>
                            <button
                              onClick={() => {
                                setSigNameInput(sig.name);
                                setSelectedStyleId(sig.styleId);
                                setSelectedPaperId(sig.paperId);
                                setSelectedInk(sig.inkColor);
                                setActiveTab('signature');
                              }}
                              className="text-[11px] text-[#C83C23] font-medium hover:underline cursor-pointer"
                            >
                              再次编辑
                            </button>
                          </div>
                        </div>
                        <SignatureCanvasPreview
                          name={sig.name}
                          styleConfig={st}
                          paperConfig={paper}
                          inkColor={sig.inkColor}
                          strokeThickness={1}
                          showSeal={true}
                          sealStyle="yin"
                          replayKey={1}
                          compact
                        />
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </main>

          {/* 3. Name Breakdown Bottom Sheet Overlay */}
          <NameDetailSheet
            item={activeDetailItem}
            surname={surname}
            isSaved={
              activeDetailItem ? savedNameIds.includes(activeDetailItem.id) : false
            }
            onClose={() => setActiveDetailItem(null)}
            onToggleSave={handleToggleSaveName}
            onJumpToSignature={handleJumpToSignature}
          />

          {/* 3.5 WeChat Rewarded Video Ad Modal Overlay */}
          <RewardedAdModal
            isOpen={adModal.isOpen}
            scene={adModal.scene}
            targetText={adModal.targetText}
            onClose={() => setAdModal((prev) => ({ ...prev, isOpen: false }))}
            onRewardSuccess={handleAdRewardSuccess}
            onActivateVip={handleActivateVip}
          />

          {/* 4. Native WeChat Mini-Program Bottom Tab Bar */}
          <nav className="h-[68px] pb-2 pt-1.5 px-3 bg-[#FFFCF7]/95 backdrop-blur-md border-t border-[#B8863B]/20 grid grid-cols-4 items-center shrink-0 z-30">
            {(
              [
                { id: 'home', label: '寻名台', icon: Compass },
                { id: 'naming', label: '智能起名', icon: BookOpen },
                { id: 'signature', label: '艺术签', icon: Feather },
                {
                  id: 'collection',
                  label: '雅集名册',
                  icon: Bookmark,
                  badge: savedNameIds.length + savedSignatures.length,
                },
              ] as {
                id: TabId;
                label: string;
                icon: React.ComponentType<{ className?: string }>;
                badge?: number;
              }[]
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex flex-col items-center justify-center py-1 rounded-xl transition-colors cursor-pointer ${
                    active ? 'text-[#C83C23]' : 'text-[#78716C] hover:text-[#1C1917]'
                  }`}
                >
                  <div className="relative">
                    <Icon className="w-5 h-5" />
                    {tab.badge ? (
                      <span className="absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#C83C23] text-white font-mono-num text-[9px] flex items-center justify-center">
                        {tab.badge}
                      </span>
                    ) : null}
                  </div>
                  <span
                    className={`text-[11px] mt-1 ${
                      active ? 'font-serif-cn font-bold' : 'font-normal'
                    }`}
                  >
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* iOS Home Indicator */}
          <div className="bg-[#FFFCF7] pb-1.5 flex justify-center shrink-0">
            <div className="w-28 h-1 rounded-full bg-[#1C1917]/20" />
          </div>
        </div>
      </div>

      {/* ================= RIGHT: INTERACTIVE UX & LAYOUT ARCHITECTURE ANALYSIS PANEL ================= */}
      <aside className="w-full max-w-[560px] space-y-4">
        {/* Top Header Card */}
        <div className="bg-[#FFFCF7] rounded-3xl p-6 gold-hairline shadow-sm">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C83C23]/10 text-[#C83C23] text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              微信小程序交互与排版设计方案
            </span>
            <button
              onClick={() => setShowDesignGuide((v) => !v)}
              className="text-xs text-[#78716C] hover:text-[#1C1917] underline cursor-pointer"
            >
              {showDesignGuide ? '收起排版解析' : '展开排版解析'}
            </button>
          </div>

          <h2 className="font-serif-cn font-bold text-2xl text-[#1C1917] mt-3">
            「字生字灭」起名 & 艺术签（激励广告变现版）排版拆解
          </h2>
          <p className="text-xs text-[#57534E] mt-1.5 leading-relaxed">
            针对您的核心商业逻辑——<strong>「用户输入名字/姓氏 → 点击生成 → 触发激励视频广告 → 解锁查看完整起名方案与艺术签名」</strong>，采用<strong>「犹抱琵琶半遮面（高悬念毛玻璃封印 + 微信原生激励广告闭环）」</strong>排版策略，大幅提升广告完播率与付费/分享转化率。
          </p>

          {/* Quick Interactive Scene Switchers */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
            {[
              {
                id: 'home' as TabId,
                title: '01. 寻名首页',
                desc: '生成入口+悬念预览',
              },
              {
                id: 'naming' as TabId,
                title: '02. 智能起名',
                desc: '点击生成→看广告揭晓',
              },
              {
                id: 'signature' as TabId,
                title: '03. 艺术签工坊',
                desc: '输入姓名→看广告解锁',
              },
              {
                id: 'collection' as TabId,
                title: '04. 雅集名册',
                desc: '名帖与签章对比投票',
              },
            ].map((step) => {
              const active = activeTab === step.id;
              return (
                <button
                  key={step.id}
                  onClick={() => setActiveTab(step.id)}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-[#1C1917] text-[#FAF6EE] border-[#1C1917] shadow-xs'
                      : 'bg-[#F8F5EE] text-[#1C1917] border-[#B8863B]/25 hover:border-[#C83C23]'
                  }`}
                >
                  <div className="text-xs font-serif-cn font-bold">{step.title}</div>
                  <div
                    className={`text-[11px] mt-0.5 ${
                      active ? 'text-[#E5B869]' : 'text-[#78716C]'
                    }`}
                  >
                    {step.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {showDesignGuide && (
          <>
            {/* 4 Core Layout & UX Architecture Principles */}
            <div className="bg-[#FFFCF7] rounded-3xl p-6 gold-hairline shadow-sm space-y-4">
              <h3 className="font-serif-cn font-bold text-base text-[#1C1917] flex items-center gap-2">
                <LayoutGrid className="w-4 h-4 text-[#C83C23]" />
                为什么这样排版？（四大核心交互法则）
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-[#F8F5EE] border border-[#B8863B]/20">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-serif-cn font-bold text-[#1C1917]">
                      1. 为什么不能做成「生硬弹窗挡死」？
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-[#C83C23]/10 text-[#C83C23]">
                      提升完播率
                    </span>
                  </div>
                  <p className="text-xs text-[#57534E] mt-1.5 leading-relaxed">
                    如果点击生成后什么都不给看只弹黑框，用户极易直接划走。现在排版采用<strong>「露出姓氏+高分98分+《宋词》出处+毛玻璃笔迹气韵，唯独锁住核心名字与签名」</strong>，吊足胃口后再引导看5秒激励广告。
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#F8F5EE] border border-[#B8863B]/20">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-serif-cn font-bold text-[#1C1917]">
                      2. 起名页「先选参推演 → 激励广告整批揭晓」
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-[#3D6B5E]/10 text-[#3D6B5E]">
                      高价值获得感
                    </span>
                  </div>
                  <p className="text-xs text-[#57534E] mt-1.5 leading-relaxed">
                    用户选好姓氏、五行、诗经楚辞后点击「立即生成」，列表展示打码的米字格封印卡与顶部黑金提示条；看完一次激励广告后整批揭晓该姓氏下的吉名及五维详批抽屉。
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#F8F5EE] border border-[#B8863B]/20">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-serif-cn font-bold text-[#1C1917]">
                      3. 艺术签「输入名字 → 点击生成 → 看广告揭封印」
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-[#B8863B]/15 text-[#9C6B27]">
                      仪式感拉满
                    </span>
                  </div>
                  <p className="text-xs text-[#57534E] mt-1.5 leading-relaxed">
                    用户输入姓名点击「生成艺术签」后，画布呈现宣纸封印态并弹出激励广告；广告倒计时结束点击「立即揭晓」，画布瞬间解封并播放一笔连绵挥毫动画与朱砂印章落款。
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#F8F5EE] border border-[#B8863B]/20">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-serif-cn font-bold text-[#1C1917]">
                      4. 二次激励变现（起名 → 艺术签双次广告点）
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-[#C83C23]/10 text-[#C83C23]">
                      LTV翻倍
                    </span>
                  </div>
                  <p className="text-xs text-[#57534E] mt-1.5 leading-relaxed">
                    用户看第1次广告解锁吉名后，点击某名字的「生成艺术签」，将再次触发艺术签专属激励广告解锁该名字的6大书法流派与高清导出，单用户自然贡献 2~3 次有效激励视频曝光。
                  </p>
                </div>
              </div>

              {/* Interactive Demo Shortcut Buttons */}
              <div className="pt-2 border-t border-[#B8863B]/15 flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs text-[#57534E] flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#B8863B]" />
                  广告锁状态快速调试：
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => {
                      setIsVip(false);
                      setUnlockedSurnames([]);
                      setUnlockedSigNames([]);
                      setUnlockedTutorialNames([]);
                      setUnlockedScoreNames([]);
                      setUnlockedEnQueries([]);
                      triggerToast('已重置为「未看广告锁定态」，请点击生成体验广告流程');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#EFEAD8] hover:bg-[#C83C23] hover:text-white text-xs font-medium text-[#1C1917] transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    重置为未看广告/非VIP态
                  </button>
                  <button
                    onClick={() => {
                      setIsVip(true);
                      setUnlockedSurnames(QUICK_SURNAMES);
                      setUnlockedSigNames([cleanSigName, '林疏影', '苏云谦', '顾星河', '沈清嘉']);
                      setUnlockedTutorialNames([cleanSigName, '林疏影', '苏云谦', '顾星河', '沈清嘉']);
                      setUnlockedScoreNames([cleanScoreName, '林疏影', '苏云谦']);
                      setUnlockedEnQueries([cleanEnChinese, '林疏影', '苏云谦']);
                      setReplayKey((k) => k + 1);
                      triggerToast('已开启「尊享VIP」：免广告解锁全部起名、8大流派成品签及逐笔慢放私教');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#1C1917] text-[#E5B869] text-xs font-medium hover:opacity-90 transition-opacity flex items-center gap-1 cursor-pointer"
                  >
                    <Crown className="w-3.5 h-3.5 text-[#E5B869]" />
                    一键开启「尊享VIP」全解锁态
                  </button>
                </div>
              </div>
            </div>

            {/* Visual & Color Spec Summary */}
            <div className="bg-[#FFFCF7] rounded-3xl p-5 gold-hairline shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="font-serif-cn font-bold text-sm text-[#1C1917] flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-[#B8863B]" />
                  东方书卷气视觉规范（避免俗套算命风）
                </span>
                <span className="text-[11px] text-[#78716C]">WCAG AAA 高对比度</span>
              </div>
              <div className="grid grid-cols-5 gap-2 text-center">
                {[
                  { name: '泾县熟宣', hex: '#F8F5EE', dark: false },
                  { name: '松烟徽墨', hex: '#1C1917', dark: true },
                  { name: '辰州朱砂', hex: '#C83C23', dark: true },
                  { name: '泥金暗纹', hex: '#B8863B', dark: true },
                  { name: '汝窑天青', hex: '#3D6B5E', dark: true },
                ].map((c) => (
                  <div
                    key={c.hex}
                    className="p-2 rounded-xl border border-black/10 flex flex-col items-center"
                    style={{ backgroundColor: c.hex }}
                  >
                    <span
                      className={`text-[11px] font-serif-cn font-bold ${
                        c.dark ? 'text-white' : 'text-[#1C1917]'
                      }`}
                    >
                      {c.name}
                    </span>
                    <span
                      className={`text-[10px] font-mono-num mt-0.5 ${
                        c.dark ? 'text-white/80' : 'text-[#57534E]'
                      }`}
                    >
                      {c.hex}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
