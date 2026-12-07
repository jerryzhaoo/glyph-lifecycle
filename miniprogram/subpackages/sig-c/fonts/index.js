// sig-c 字体入口（静态 require 让编译器收录字体文件）
const FONTS = {
  ZhiMangXing: require('./ZhiMangXing.js'),
  LiuJianMaoCao: require('./LiuJianMaoCao.js'),
};
module.exports = FONTS;
