// sig-b 字体入口（静态 require 让编译器收录字体文件）
const FONTS = {
  YSXiaXing: require('./YSXiaXing.js'),
  HLZhuoShu: require('./HLZhuoShu.js'),
};
module.exports = FONTS;
