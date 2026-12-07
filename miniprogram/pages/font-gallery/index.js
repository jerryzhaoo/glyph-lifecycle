// ==================== 字体目录页（主包） ====================
// 6 款艺术签字体分装在 3 个分包里。主包拿不到分包内的字体数据，
// 因此本页只做目录：点击某款 → 跳转到它所在分包的预览页渲染。
const { FONT_LIST } = require('../../utils/signatureStyles');

Page({
  data: {
    groups: [],
    total: FONT_LIST.length,
    name: '林疏影',
  },

  onLoad(query) {
    let name = '林疏影';
    if (query && query.name) {
      try {
        name = decodeURIComponent(query.name) || '林疏影';
      } catch (e) {
        name = query.name;
      }
    }

    // 按分包分组
    const pkgOrder = ['sig-a', 'sig-b', 'sig-c'];
    const map = {};
    FONT_LIST.forEach(function (f) {
      if (!map[f.pkg]) map[f.pkg] = [];
      map[f.pkg].push(f);
    });

    const groups = [];
    pkgOrder.forEach(function (pkg, i) {
      if (!map[pkg]) return;
      groups.push({
        pkg: pkg,
        label: '第 ' + (i + 1) + ' 组',
        fonts: map[pkg],
      });
    });

    this.setData({ groups: groups, name: name });
  },

  openFont(e) {
    const family = e.currentTarget.dataset.family;
    const pkg = e.currentTarget.dataset.pkg;
    wx.navigateTo({
      url: '/subpackages/' + pkg + '/pages/gallery/index?font=' + family +
        '&name=' + encodeURIComponent(this.data.name),
    });
  },

  useThis(e) {
    const family = e.currentTarget.dataset.family;
    const app = getApp();
    if (app && app.globalData) app.globalData.selectedFontFamily = family;
    wx.navigateBack();
  },

  back() {
    wx.navigateBack();
  },
});
