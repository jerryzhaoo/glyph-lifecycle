const { iconsFor } = require('../../utils/icons');
const IC = {
  cream: iconsFor('#FAF6EE'), goldlt: iconsFor('#E5B869'), gold: iconsFor('#B8863B'),
  ink: iconsFor('#1C1917'), green: iconsFor('#3D6B5E'),
};

const SCENE_META = {
  naming: { icon: '名', title: '专属吉名批注已生成', desc: '含生辰八字喜用、期望性格匹配、典籍出处与重名率详批' },
  name_score: { icon: '测', title: '姓名八字综合打分已出炉', desc: '含生辰八字契合度、音律字形五维评分、性格暗示与逐字训诂' },
  english_name: { icon: '英', title: '高阶中英谐音/意境英文名已匹配', desc: '含谐音共鸣、意境同源、拉丁词源音标与欧美职场印象分' },
  signature: { icon: '签', title: '大师级艺术签已挥毫', desc: '含8大流派刀锋笔触、朱砂私印与高清宣纸原图' },
  stroke_tutorial: { icon: '笔', title: '解锁一笔运笔下笔顺序 & 慢放跟练', desc: '含第1笔至末笔真实下笔顺序、0.25x极慢教学、逐笔进度拖拽与朱砂描红字帖' },
};

Component({
  properties: {
    isOpen: { type: Boolean, value: false },
    scene: { type: String, value: 'naming' },
    targetText: { type: String, value: '' },
    showVip: { type: Boolean, value: true },
  },
  data: { ic: IC, step: 'confirm', secondsLeft: 5, finished: false, sceneIcon: '名', sceneTitle: '', sceneDesc: '' },
  observers: {
    isOpen(v) {
      if (v) {
        const meta = SCENE_META[this.data.scene] || SCENE_META.naming;
        this.setData({
          step: 'confirm',
          secondsLeft: 5,
          finished: false,
          sceneIcon: meta.icon,
          sceneTitle: meta.title,
          sceneDesc: meta.desc,
        });
      } else if (this._timer) {
        clearInterval(this._timer);
      }
    },
  },
  lifetimes: {
    detached() {
      if (this._timer) clearInterval(this._timer);
    },
  },
  methods: {
    noop() {},
    onClose() {
      if (this._timer) clearInterval(this._timer);
      this.triggerEvent('close');
    },
    startPlay() {
      this.setData({ step: 'playing', secondsLeft: 5, finished: false });
      if (this._timer) clearInterval(this._timer);
      this._timer = setInterval(() => {
        const s = this.data.secondsLeft - 1;
        if (s <= 0) {
          clearInterval(this._timer);
          this.setData({ secondsLeft: 0, finished: true });
        } else {
          this.setData({ secondsLeft: s });
        }
      }, 1000);
    },
    onReward() {
      if (!this.data.finished) return;
      this.triggerEvent('rewardsuccess');
    },
    onVip() {
      this.triggerEvent('activatevip');
    },
  },
});
