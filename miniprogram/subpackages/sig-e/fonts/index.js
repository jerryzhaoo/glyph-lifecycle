// sig-e 分包字体入口
// 通过静态 require 让微信编译器收录字体文件（否则会被当成未使用的文件丢弃）
// app.json 的 subPackages[].entry 指向本文件，分包注入时自动执行
const FONTS = {
  AliDongFang: require('./AliDongFang.js'),
  FeiHuaSong: require('./FeiHuaSong.js'),
  HouZunSong: require('./HouZunSong.js'),
  MuYao: require('./MuYao.js'),
  SanJiXing: require('./SanJiXing.js'),
  YFHanChan: require('./YFHanChan.js'),
};

// 注册到全局，主包渲染时从这里读取字体数据
const app = getApp();
if (app && app.globalData) {
  app.globalData.__sigFonts = Object.assign(app.globalData.__sigFonts || {}, FONTS);
}

module.exports = FONTS;
