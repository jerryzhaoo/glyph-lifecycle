Component({
  properties: {
    title: { type: String, value: '字生字灭' },
  },
  data: { statusBarHeight: 20, navHeight: 64 },
  lifetimes: {
    attached() {
      const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
      const sb = info.statusBarHeight || 20;
      // 88rpx 按屏幕宽度换算成 px
      const rpx = (info.windowWidth || 375) / 750;
      this.setData({ statusBarHeight: sb, navHeight: sb + 88 * rpx });
    },
  },
});
