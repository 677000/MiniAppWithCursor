// view.ts
Page({
  data: {
    contentId: '',
    content: null as any,
    qrCodeUrl: '',
    loading: true,
  },

  onLoad(options: any) {
    // 从页面参数或二维码参数中获取contentId
    let contentId = options.id || ''
    
    // 处理小程序码扫描后的scene参数（需要解码）
    if (!contentId && options.scene) {
      contentId = decodeURIComponent(options.scene)
    }
    
    if (contentId) {
      this.setData({
        contentId,
      })
      this.loadContent(contentId)
    } else {
      // 如果没有参数，显示扫描二维码功能
      this.setData({
        loading: false,
      })
    }
  },

  // 扫描二维码
  scanQRCode() {
    wx.scanCode({
      success: (res) => {
        console.log('扫描结果', res)
        // 解析二维码内容，获取contentId
        const contentId = this.parseQRCodeContent(res.result)
        if (contentId) {
          this.setData({
            contentId,
          })
          this.loadContent(contentId)
        } else {
          wx.showToast({
            title: '无效的二维码',
            icon: 'none',
          })
        }
      },
      fail: (err) => {
        console.error('扫描失败', err)
        if (err.errMsg !== 'scanCode:fail cancel') {
          wx.showToast({
            title: '扫描失败',
            icon: 'none',
          })
        }
      },
    })
  },

  // 解析二维码内容
  parseQRCodeContent(qrContent: string): string {
    // 假设二维码内容是 JSON 格式: {"type":"content","id":"xxx"}
    // 或者直接是 contentId
    try {
      const data = JSON.parse(qrContent)
      if (data.type === 'content' && data.id) {
        return data.id
      }
    } catch (e) {
      // 如果不是JSON，可能是直接的ID
      if (qrContent) {
        return qrContent
      }
    }
    return ''
  },

  // 加载内容
  async loadContent(contentId: string) {
    wx.showLoading({
      title: '加载中...',
    })

    try {
      const db = wx.cloud.database()
      const res = await db.collection('content').doc(contentId).get()

      if (res.data) {
        this.setData({
          content: res.data,
          loading: false,
        })
      } else {
        throw new Error('内容不存在')
      }
    } catch (err: any) {
      console.error('加载内容失败', err)
      wx.showToast({
        title: err.message || '加载失败',
        icon: 'none',
      })
      this.setData({
        loading: false,
      })
    } finally {
      wx.hideLoading()
    }
  },

  // 格式化时间
  formatTime(date: Date | string): string {
    const d = typeof date === 'string' ? new Date(date) : date
    if (!d || isNaN(d.getTime())) {
      return ''
    }
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const hour = String(d.getHours()).padStart(2, '0')
    const minute = String(d.getMinutes()).padStart(2, '0')
    return `${year}-${month}-${day} ${hour}:${minute}`
  },

  // 格式化音频时长
  formatDuration(ms: number): string {
    const seconds = Math.floor(ms / 1000)
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = seconds % 60
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  },

  // 预览图片
  previewImage(e: any) {
    const current = e.currentTarget.dataset.url
    wx.previewImage({
      urls: this.data.content.images,
      current,
    })
  },
})

