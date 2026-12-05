/**
 * IPlatformAdapter Implementation for WeChat Mini Game (wx.*)
 * Encapsulates real WeChat APIs with built-in IAA frequency caps & safe dev-mode fallbacks
 * so projects run cleanly in WeChat DevTools even before live adUnitIds are pasted in.
 */

export class WeChatPlatformAdapter {
  constructor(skin) {
    this.skin = skin;
    this.hasWx = typeof wx !== 'undefined';
    this.rewardedAd = null;
    this.interstitialAd = null;
    this.bannerAd = null;

    // Commercialization frequency protection (protects D1 retention!)
    this.clearedStagesCount = 0;
    this.lastInterstitialAt = 0;
    this.lastRewardAdAt = 0;

    if (this.hasWx) {
      this._initShareMenu();
      this._initAds();
    }
  }

  _isPlaceholderAdId(id) {
    return !id || String(id).startsWith('adunit-rhythm-') || String(id).startsWith('adunit-office-') || String(id).startsWith('adunit-chef-');
  }

  _initShareMenu() {
    try {
      if (wx.showShareMenu) {
        wx.showShareMenu({ withShareTicket: true, menus: ['shareAppMessage', 'shareTimeline'] });
      }
      if (wx.onShareAppMessage) {
        wx.onShareAppMessage(() => ({
          title: `${this.skin.brand.gameName}：${this.skin.brand.subtitle}`,
        }));
      }
    } catch (_) {}
  }

  _initAds() {
    const units = (this.skin.brand && this.skin.brand.adUnits) || {};
    try {
      if (wx.createRewardedVideoAd && !this._isPlaceholderAdId(units.rewardedVideoId)) {
        this.rewardedAd = wx.createRewardedVideoAd({ adUnitId: units.rewardedVideoId });
        this.rewardedAd.onError(() => {});
      }
      if (wx.createInterstitialAd && !this._isPlaceholderAdId(units.interstitialId)) {
        this.interstitialAd = wx.createInterstitialAd({ adUnitId: units.interstitialId });
        this.interstitialAd.onError(() => {});
      }
    } catch (_) {}
  }

  createAudioContext() {
    if (this.hasWx && typeof wx.createWebAudioContext === 'function') {
      return wx.createWebAudioContext();
    }
    if (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      return new Ctx();
    }
    return null;
  }

  vibrate(level = 'light') {
    if (!this.hasWx || typeof wx.vibrateShort !== 'function') return;
    try {
      wx.vibrateShort({ type: level }); // 'light' | 'medium' | 'heavy'
    } catch (_) {}
  }

  loadStorage(key, fallback) {
    if (!this.hasWx || typeof wx.getStorageSync !== 'function') return fallback;
    try {
      const raw = wx.getStorageSync(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  saveStorage(key, value) {
    if (!this.hasWx || typeof wx.setStorageSync !== 'function') return;
    try {
      wx.setStorageSync(key, JSON.stringify(value));
    } catch (_) {}
  }

  showRewardedVideoAd({ onReward, onCancel }) {
    // DevTools fallback if placeholder adUnitId hasn't been replaced with real MP adUnitId yet
    if (!this.rewardedAd) {
      if (this.hasWx && wx.showModal) {
        wx.showModal({
          title: '激励视频占位演示',
          content: '上线前请在 activeSkin.js 填入微信公众平台申请的真实 rewardedVideoId，当前直接发放奖励以便真机测试。',
          showCancel: true,
          confirmText: '领取奖励',
          success: (res) => {
            if (res.confirm) {
              this.lastRewardAdAt = Date.now();
              if (onReward) onReward();
            } else if (onCancel) {
              onCancel();
            }
          },
        });
      } else if (onReward) {
        onReward();
      }
      return;
    }

    const handleClose = (res) => {
      this.rewardedAd.offClose(handleClose);
      const completed = !res || res.isEnded;
      if (completed) {
        this.lastRewardAdAt = Date.now();
        if (onReward) onReward();
      } else if (onCancel) {
        onCancel();
      }
    };
    this.rewardedAd.onClose(handleClose);
    this.rewardedAd.show().catch(() => {
      this.rewardedAd.load().then(() => this.rewardedAd.show()).catch(() => {
        this.rewardedAd.offClose(handleClose);
        if (onCancel) onCancel();
      });
    });
  }

  maybeShowInterstitialAfterClear() {
    this.clearedStagesCount++;
    if (!this.interstitialAd) return;
    const now = Date.now();
    // Protect first 3 novice levels + 90s interstitial gap + 120s grace after rewarded video
    if (this.clearedStagesCount <= 3) return;
    if (now - this.lastInterstitialAt < 90_000) return;
    if (now - this.lastRewardAdAt < 120_000) return;
    this.lastInterstitialAt = now;
    this.interstitialAd.show().catch(() => {});
  }

  showBanner(visible) {
    if (!this.hasWx || typeof wx.createBannerAd !== 'function') return;
    const units = (this.skin.brand && this.skin.brand.adUnits) || {};
    if (this._isPlaceholderAdId(units.bannerId)) return;
    try {
      if (!this.bannerAd && visible) {
        const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
        this.bannerAd = wx.createBannerAd({
          adUnitId: units.bannerId,
          style: { left: 0, top: info.windowHeight - 90, width: info.windowWidth },
        });
        this.bannerAd.onError(() => {});
      }
      if (this.bannerAd) {
        if (visible) this.bannerAd.show().catch(() => {});
        else this.bannerAd.hide();
      }
    } catch (_) {}
  }

  shareGame(customTitle, imageUrl = '') {
    if (!this.hasWx || typeof wx.shareAppMessage !== 'function') return;
    try {
      const payload = {
        title: customTitle || `${this.skin.brand.gameName}：${this.skin.brand.subtitle}`,
      };
      if (imageUrl) payload.imageUrl = imageUrl;
      wx.shareAppMessage(payload);
    } catch (_) {}
  }

  /**
   * Opens native WeChat Album / Camera picker (wx.chooseMedia with wx.chooseImage fallback)
   * and returns a loaded wx.createImage() ready for Canvas cropping & realistic destruction!
   */
  choosePhotoImage({ onSuccess, onCancel }) {
    if (!this.hasWx) {
      if (onCancel) onCancel();
      return;
    }
    const loadTempPath = (tempPath) => {
      if (!tempPath || typeof wx.createImage !== 'function') {
        if (onCancel) onCancel();
        return;
      }
      const img = wx.createImage();
      img.onload = () => { if (onSuccess) onSuccess(img); };
      img.onerror = () => { if (onCancel) onCancel(); };
      img.src = tempPath;
    };

    try {
      if (typeof wx.chooseMedia === 'function') {
        wx.chooseMedia({
          count: 1,
          mediaType: ['image'],
          sourceType: ['album', 'camera'],
          sizeType: ['compressed'],
          success: (res) => {
            const file = res && res.tempFiles && res.tempFiles[0];
            loadTempPath(file && file.tempFilePath);
          },
          fail: () => { if (onCancel) onCancel(); },
        });
      } else if (typeof wx.chooseImage === 'function') {
        wx.chooseImage({
          count: 1,
          sizeType: ['compressed'],
          sourceType: ['album', 'camera'],
          success: (res) => {
            const path = res && res.tempFilePaths && res.tempFilePaths[0];
            loadTempPath(path);
          },
          fail: () => { if (onCancel) onCancel(); },
        });
      } else if (onCancel) {
        onCancel();
      }
    } catch (_) {
      if (onCancel) onCancel();
    }
  }

  /**
   * Exports a generated Destruction Poster offscreen Canvas to a temp PNG and opens WeChat share sheet!
   */
  shareCanvasPoster(posterCanvas, customTitle) {
    if (!this.hasWx || !posterCanvas) {
      this.shareGame(customTitle);
      return;
    }
    try {
      if (typeof posterCanvas.toTempFilePath === 'function') {
        posterCanvas.toTempFilePath({
          fileType: 'png',
          quality: 0.92,
          success: (res) => {
            this.shareGame(customTitle, res && res.tempFilePath ? res.tempFilePath : '');
          },
          fail: () => this.shareGame(customTitle),
        });
        return;
      }
    } catch (_) {}
    this.shareGame(customTitle);
  }
}
