const WUXING_BADGE_STYLE = {
  木: { bg: '#E7F2EC', text: '#2D6A4F', border: '#B7DEC9' },
  火: { bg: '#FCEAE6', text: '#C83C23', border: '#F3BFB5' },
  土: { bg: '#F7EFE0', text: '#9C6B27', border: '#E4CCA3' },
  金: { bg: '#F5F2EB', text: '#7C6A46', border: '#DDD3BE' },
  水: { bg: '#E6F0F5', text: '#2B5B75', border: '#B6D4E4' },
};
const { SURNAME_PINYIN_MAP } = require('../../utils/nameData');
const { SURNAME_PY } = require('../../utils/pinyinData');
const { iconsFor } = require('../../utils/icons');
const IC = { red: iconsFor('#C83C23'), gold: iconsFor('#B8863B'), cream: iconsFor('#FAF6EE') };

Component({
  properties: {
    item: { type: Object, value: null },
    surname: { type: String, value: '林' },
    isSaved: { type: Boolean, value: false },
  },
  data: { ic: IC, fullName: '', surnamePinyin: 'lín', toneShort: '', radarMetrics: [], wuxingMap: WUXING_BADGE_STYLE },
  observers: {
    'item, surname': function (item, surname) {
      if (!item) return;
      const cs = (surname || '林').trim().slice(0, 2);
      this.setData({
        fullName: cs + item.givenName,
        surnamePinyin: SURNAME_PY[cs] || SURNAME_PINYIN_MAP[cs] || 'lín',
        toneShort: (item.tonePattern || '').split('（')[0],
        radarMetrics: [
          { label: '音律声调', value: item.radar.yinlv },
          { label: '字形结构', value: item.radar.zixing },
          { label: '文化意蕴', value: item.radar.yiyun },
          { label: '五行契合', value: item.radar.wuxingScore },
          { label: '经典诗意', value: item.radar.shiyi },
        ],
      });
    },
  },
  methods: {
    noop() {},
    onClose() { this.triggerEvent('close'); },
    onToggleSave() { this.triggerEvent('togglesave'); },
    onJumpSignature() { this.triggerEvent('jumpsig', { name: this.data.fullName }); },
  },
});
