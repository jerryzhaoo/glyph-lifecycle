import React from 'react';
import {
  BookOpen,
  Feather,
  Heart,
  Sparkles,
  Volume2,
  X,
  CheckCircle2,
} from 'lucide-react';
import { GeneratedNameItem, SURNAME_PINYIN_MAP, WuxingType } from '../data/nameData';

interface NameDetailSheetProps {
  item: GeneratedNameItem | null;
  surname: string;
  isSaved: boolean;
  onClose: () => void;
  onToggleSave: (item: GeneratedNameItem) => void;
  onJumpToSignature: (fullName: string) => void;
}

const WUXING_BADGE_STYLE: Record<
  WuxingType,
  { bg: string; text: string; border: string }
> = {
  木: { bg: '#E7F2EC', text: '#2D6A4F', border: '#B7DEC9' },
  火: { bg: '#FCEAE6', text: '#C83C23', border: '#F3BFB5' },
  土: { bg: '#F7EFE0', text: '#9C6B27', border: '#E4CCA3' },
  金: { bg: '#F5F2EB', text: '#7C6A46', border: '#DDD3BE' },
  水: { bg: '#E6F0F5', text: '#2B5B75', border: '#B6D4E4' },
};

export const NameDetailSheet: React.FC<NameDetailSheetProps> = ({
  item,
  surname,
  isSaved,
  onClose,
  onToggleSave,
  onJumpToSignature,
}) => {
  if (!item) return null;

  const cleanSurname = (surname || '林').trim().slice(0, 2);
  const fullName = `${cleanSurname}${item.givenName}`;
  const surnamePinyin = SURNAME_PINYIN_MAP[cleanSurname] || 'lín';

  const radarMetrics = [
    { label: '音律声调', value: item.radar.yinlv },
    { label: '字形结构', value: item.radar.zixing },
    { label: '文化意蕴', value: item.radar.yiyun },
    { label: '五行契合', value: item.radar.wuxingScore },
    { label: '经典诗意', value: item.radar.shiyi },
  ];

  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-end bg-black/45 backdrop-blur-[2px] transition-opacity">
      <div
        className="relative w-full max-h-[86%] bg-[#F8F5EE] rounded-t-[26px] shadow-2xl border-t border-[#B8863B]/30 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Grab Bar & Header */}
        <div className="pt-3 pb-2.5 px-5 bg-[#FFFCF7] border-b border-[#B8863B]/15 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-[#C83C23]/10 text-[#C83C23] border border-[#C83C23]/20">
              名帖详批 · {item.sourceType}
            </span>
            <span className="text-xs text-[#78716C]">
              综合雅评 <strong className="font-mono-num text-[#C83C23]">{item.score}</strong> 分
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-[#EFEAD8] text-[#57534E] flex items-center justify-center hover:bg-[#E5DEC9] transition-colors"
            aria-label="关闭详情"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 space-y-4 overflow-y-auto no-scrollbar">
          {/* Mi-zi-ge Character Breakdown Card */}
          <div className="bg-[#FFFCF7] rounded-2xl p-4 gold-hairline shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-[#57534E] font-medium flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#B8863B]" />
                米字格字形与音律拆解
              </span>
              <span className="text-[11px] text-[#78716C] flex items-center gap-1">
                <Volume2 className="w-3 h-3 text-[#C83C23]" />
                {item.tonePattern.split('（')[0]}
              </span>
            </div>

            {/* Character Grids */}
            <div className="flex items-center justify-center gap-3 py-1">
              {/* Surname Box */}
              <div className="flex flex-col items-center">
                <span className="text-[11px] text-[#78716C] font-mono-num mb-1">
                  {surnamePinyin}
                </span>
                <div className="mizi-grid w-16 h-16 rounded-lg flex items-center justify-center">
                  <span className="font-serif-cn text-3xl font-bold text-[#1C1917] relative z-10">
                    {cleanSurname}
                  </span>
                </div>
                <span className="mt-1.5 text-[10px] px-2 py-0.5 rounded-full bg-[#EFEAD8] text-[#57534E]">
                  姓氏本源
                </span>
              </div>

              {/* Given Name Boxes */}
              {item.chars.map((ch, idx) => {
                const badge = WUXING_BADGE_STYLE[ch.wuxing];
                return (
                  <div key={idx} className="flex flex-col items-center">
                    <span className="text-[11px] text-[#78716C] font-mono-num mb-1">
                      {ch.pinyin}
                    </span>
                    <div className="mizi-grid w-16 h-16 rounded-lg flex items-center justify-center">
                      <span className="font-serif-cn text-3xl font-bold text-[#1C1917] relative z-10">
                        {ch.char}
                      </span>
                    </div>
                    <span
                      className="mt-1.5 text-[10px] px-2 py-0.5 rounded-full font-medium"
                      style={{
                        backgroundColor: badge.bg,
                        color: badge.text,
                        border: `1px solid ${badge.border}`,
                      }}
                    >
                      五行属{ch.wuxing} · {ch.strokes}画
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Individual Character Explanations */}
            <div className="mt-3.5 pt-3 border-t border-[#B8863B]/15 space-y-2">
              {item.chars.map((ch, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-xs">
                  <span className="w-5 h-5 rounded bg-[#EFEAD8] text-[#1C1917] font-serif-cn font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {ch.char}
                  </span>
                  <p className="text-[#57534E] leading-relaxed">
                    <strong className="text-[#1C1917] font-medium">字义训诂：</strong>
                    {ch.meaning}。
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Classical Literature Provenance */}
          <div className="bg-[#FFFCF7] rounded-2xl p-4 gold-hairline">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#57534E] mb-2">
              <BookOpen className="w-3.5 h-3.5 text-[#C83C23]" />
              典籍出处与名家批注
            </div>
            <div className="p-3 rounded-xl bg-[#F8F5EE] border-l-2 border-[#C83C23]">
              <p className="font-serif-cn text-sm text-[#1C1917] leading-relaxed tracking-wide">
                「{item.quote}」
              </p>
              <p className="text-[11px] text-[#78716C] mt-1 text-right">
                —— {item.sourceTitle}
              </p>
            </div>
            <p className="mt-2.5 text-xs text-[#57534E] leading-relaxed">
              {item.commentary}
            </p>
            <div className="mt-2.5 pt-2.5 border-t border-[#B8863B]/15 flex items-center justify-between text-[11px] text-[#78716C]">
              <span>全国重名率预估：{item.duplicateRate}</span>
              <span className="text-[#3D6B5E] flex items-center gap-1 font-medium">
                <CheckCircle2 className="w-3 h-3" /> 字形匀称易签写
              </span>
            </div>
          </div>

          {/* 5-Dimension Aesthetic Evaluation Bars */}
          <div className="bg-[#FFFCF7] rounded-2xl p-4 gold-hairline">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-medium text-[#57534E]">
                五维国学美名评测
              </span>
              <span className="text-[11px] text-[#B8863B] font-medium">
                {item.tonePattern}
              </span>
            </div>
            <div className="space-y-2">
              {radarMetrics.map((m) => (
                <div key={m.label} className="flex items-center gap-2.5 text-xs">
                  <span className="w-16 text-[#57534E] shrink-0">{m.label}</span>
                  <div className="flex-1 h-2 rounded-full bg-[#EFEAD8] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#B8863B] to-[#C83C23]"
                      style={{ width: `${m.value}%` }}
                    />
                  </div>
                  <span className="w-8 text-right font-mono-num text-[11px] font-semibold text-[#1C1917]">
                    {m.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sticky Bottom Actions: Cross-pollination to Signature Studio */}
        <div className="p-3.5 bg-[#FFFCF7] border-t border-[#B8863B]/20 flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => onToggleSave(item)}
            className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-all ${
              isSaved
                ? 'bg-[#C83C23]/10 border-[#C83C23] text-[#C83C23]'
                : 'bg-[#F8F5EE] border-[#B8863B]/30 text-[#1C1917]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isSaved ? 'fill-[#C83C23]' : ''}`} />
            {isSaved ? '已收入名册' : '收入名册'}
          </button>

          <button
            onClick={() => onJumpToSignature(fullName)}
            className="flex-1 py-2.5 px-4 rounded-xl bg-[#C83C23] hover:bg-[#B2321B] text-white text-xs font-medium flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <Feather className="w-4 h-4" />
            为「{fullName}」定制一笔艺术签
          </button>
        </div>
      </div>
    </div>
  );
};
