import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Crown,
  Film,
  LockOpen,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

export type AdUnlockScene =
  | 'naming'
  | 'name_score'
  | 'english_name'
  | 'signature'
  | 'stroke_tutorial';

interface RewardedAdModalProps {
  isOpen: boolean;
  scene: AdUnlockScene;
  targetText: string; // e.g. "「林」氏诗典吉名方案" or "「林疏影」一笔艺术签"
  onClose: () => void;
  onRewardSuccess: () => void;
  onActivateVip?: () => void;
}

export const RewardedAdModal: React.FC<RewardedAdModalProps> = ({
  isOpen,
  scene,
  targetText,
  onClose,
  onRewardSuccess,
  onActivateVip,
}) => {
  const [step, setStep] = useState<'confirm' | 'playing'>('confirm');
  const [secondsLeft, setSecondsLeft] = useState<number>(5);
  const [muted, setMuted] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setStep('confirm');
      setSecondsLeft(5);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || step !== 'playing') return;
    if (secondsLeft <= 0) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, step, secondsLeft]);

  if (!isOpen) return null;

  const startAdPlayback = () => {
    setStep('playing');
    setSecondsLeft(5);
  };

  const isFinished = secondsLeft === 0;

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4">
      {/* STEP 1: Pre-Ad Confirmation Gate (High-Conversion Teaser Dialog) */}
      {step === 'confirm' && (
        <div className="w-full max-w-[325px] bg-[#FFFCF7] rounded-3xl border border-[#B8863B]/40 shadow-2xl overflow-hidden animate-seal">
          {/* Top Oriental Banner */}
          <div className="bg-gradient-to-br from-[#231F1D] via-[#2F2925] to-[#1A1715] p-5 text-center relative overflow-hidden">
            <button
              onClick={onClose}
              className="absolute top-3 right-3 w-7 h-7 rounded-full bg-white/10 text-[#D6CFC7] flex items-center justify-center hover:bg-white/20 cursor-pointer"
              title="稍后再看"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-[#C83C23] text-[#FAF6EE] font-serif-cn font-bold text-xl flex items-center justify-center mx-auto shadow-md border border-[#E5B869]/40">
              {scene === 'naming' && '名'}
              {scene === 'name_score' && '测'}
              {scene === 'english_name' && '英'}
              {scene === 'signature' && '签'}
              {scene === 'stroke_tutorial' && '笔'}
            </div>

            <span className="inline-block mt-2.5 px-2.5 py-0.5 rounded-full bg-[#B8863B]/25 border border-[#E5B869]/35 text-[10px] text-[#E5B869] tracking-widest">
              {scene === 'stroke_tutorial'
                ? '字生字灭 · VIP 书法家拆解私教'
                : '字生字灭 · 笔墨推演已完成'}
            </span>
            <h3 className="font-serif-cn font-bold text-lg text-[#FAF6EE] mt-1.5">
              {scene === 'naming' && '专属吉名批注已生成'}
              {scene === 'name_score' && '姓名八字综合打分已出炉'}
              {scene === 'english_name' && '高阶中英谐音/意境英文名已匹配'}
              {scene === 'signature' && '大师级艺术签已挥毫'}
              {scene === 'stroke_tutorial' && '解锁一笔运笔下笔顺序 & 慢放跟练'}
            </h3>
          </div>

          {/* Body */}
          <div className="p-5 text-center space-y-3.5">
            <div className="p-3 rounded-2xl bg-[#F8F5EE] border border-[#B8863B]/25">
              <p className="text-xs text-[#57534E]">待揭晓内容</p>
              <p className="font-serif-cn font-bold text-sm text-[#1C1917] mt-0.5">
                {targetText}
              </p>
              <p className="text-[11px] text-[#3D6B5E] mt-1 flex items-center justify-center gap-1">
                <Sparkles className="w-3 h-3" />
                {scene === 'naming' && '含生辰八字喜用、期望性格匹配、典籍出处与重名率详批'}
                {scene === 'name_score' && '含生辰八字契合度、音律字形五维评分、性格暗示与逐字训诂'}
                {scene === 'english_name' && '含谐音共鸣、意境同源、拉丁词源音标与欧美职场印象分'}
                {scene === 'stroke_tutorial' && '含第1笔至末笔真实下笔顺序、0.25x极慢教学、逐笔进度拖拽与朱砂描红字帖'}
                {scene === 'signature' && '含8大流派刀锋笔触、朱砂私印与高清宣纸原图'}
              </p>
            </div>

            <p className="text-xs text-[#57534E] leading-relaxed">
              {scene === 'stroke_tutorial' ? (
                <>
                  「下笔顺序分解与慢速跟练」为<strong>字生字灭 VIP 专属高阶权益</strong>。您可开通终身 VIP 免广告畅享，或<strong>观看一段5秒激励广告免费解锁本名跟练</strong>。
                </>
              ) : (
                <>
                  为维持「字生字灭」古籍字库与书法引擎免费开放，观看一段简短激励视频广告即可<strong>完整解锁本次生成结果</strong>。
                </>
              )}
            </p>

            <div className="space-y-2 pt-1">
              <button
                onClick={startAdPlayback}
                className="w-full py-3 px-4 rounded-2xl bg-[#C83C23] hover:bg-[#B2321B] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" />
                {scene === 'stroke_tutorial'
                  ? '看5秒视频 · 免费解锁本名运笔教学'
                  : '看视频免费解锁生成结果 (5秒体验)'}
              </button>

              {onActivateVip && (
                <button
                  onClick={onActivateVip}
                  className="w-full py-2.5 px-4 rounded-2xl bg-gradient-to-r from-[#231F1D] via-[#342C26] to-[#1D1917] text-[#E5B869] border border-[#E5B869]/40 text-xs font-medium flex items-center justify-center gap-1.5 shadow-xs hover:opacity-95 cursor-pointer"
                >
                  <Crown className="w-3.5 h-3.5 text-[#E5B869]" />
                  开通字生字灭终身 VIP (¥19.9 免广告全解锁)
                </button>
              )}

              <button
                onClick={onClose}
                className="w-full py-2 text-[11px] text-[#78716C] hover:text-[#1C1917] cursor-pointer"
              >
                暂不解锁，继续查看成品字
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: Authentic WeChat Mini-Program Rewarded Video Ad Player */}
      {step === 'playing' && (
        <div className="w-full h-full flex flex-col justify-between bg-[#141210] rounded-3xl overflow-hidden border border-[#B8863B]/30 p-4 text-white relative">
          {/* Top WeChat Official Ad Bar */}
          <div className="flex items-center justify-between z-10">
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-black/55 border border-white/15 text-[11px]">
              <Film className="w-3.5 h-3.5 text-[#E5B869]" />
              <span>
                {isFinished
                  ? '已获得「字生字灭」解锁奖励'
                  : `微信激励广告 · ${secondsLeft} 秒后可领取奖励`}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setMuted((m) => !m)}
                className="w-7 h-7 rounded-full bg-black/55 border border-white/15 flex items-center justify-center cursor-pointer"
                title="静音切换"
              >
                {muted ? (
                  <VolumeX className="w-3.5 h-3.5 text-white/70" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-white" />
                )}
              </button>

              <button
                onClick={() => {
                  if (isFinished) {
                    onRewardSuccess();
                  } else {
                    onClose();
                  }
                }}
                className={`px-3 py-1 rounded-full text-[11px] font-medium border transition-all cursor-pointer ${
                  isFinished
                    ? 'bg-[#C83C23] border-[#E5B869] text-white'
                    : 'bg-black/55 border-white/15 text-white/70'
                }`}
              >
                {isFinished ? '关闭并查看结果' : '跳过(无奖励)'}
              </button>
            </div>
          </div>

          {/* Center Simulated Brand Video Visual */}
          <div className="my-auto text-center px-3 space-y-4 relative">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-[#C83C23] to-[#8F2412] mx-auto flex items-center justify-center shadow-2xl border border-[#E5B869]/40">
              <span className="font-brush-xing text-4xl text-[#FAF6EE]">墨韵</span>
            </div>

            <div className="space-y-1.5">
              <span className="px-2.5 py-0.5 rounded bg-[#E5B869]/20 text-[#E5B869] text-[10px]">
                精选国风文创广告演示
              </span>
              <h4 className="font-serif-cn font-bold text-lg text-[#FAF6EE]">
                徽州非遗松烟墨 · 礼盒装限时特惠
              </h4>
              <p className="text-xs text-white/70 max-w-[250px] mx-auto leading-relaxed">
                一字一生灭，一墨一乾坤。古法手制徽墨与泾县洒金宣纸套装。
              </p>
            </div>

            {/* Progress Bar */}
            <div className="w-48 mx-auto h-1.5 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#E5B869] to-[#C83C23] transition-all duration-700"
                style={{ width: `${((5 - secondsLeft) / 5) * 100}%` }}
              />
            </div>
          </div>

          {/* Bottom Action CTA */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/15 flex items-center justify-between">
            <div className="text-left">
              <div className="text-xs font-semibold text-[#FAF6EE] flex items-center gap-1">
                {isFinished ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[#4ADE80]" />
                    <span>解锁成功！点击右侧按钮揭晓</span>
                  </>
                ) : (
                  <span>正在为您推演并装裱结果…</span>
                )}
              </div>
              <p className="text-[10px] text-white/65 mt-0.5 truncate max-w-[175px]">
                {targetText}
              </p>
            </div>

            <button
              disabled={!isFinished}
              onClick={onRewardSuccess}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
                isFinished
                  ? 'bg-[#C83C23] text-white shadow-lg cursor-pointer hover:bg-[#B2321B]'
                  : 'bg-white/15 text-white/45 cursor-not-allowed'
              }`}
            >
              <LockOpen className="w-3.5 h-3.5" />
              {isFinished ? '立即揭晓' : `倒计时 ${secondsLeft}s`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
