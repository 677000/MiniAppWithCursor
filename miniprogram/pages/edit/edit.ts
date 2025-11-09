// edit.ts
Page({
  data: {
    text: '',
    textLength: 0,
    maxTextLength: 1000,
    images: [] as string[],
    videos: [] as string[],
    audioUrl: '',
    audioDuration: 0,
    isRecording: false,
    showPreview: false,
    recordingTimer: 0,
    recorderManager: null as any,
    timer: null as any,
  },

  onLoad() {
    // 初始化录音管理器
    const recorderManager = wx.getRecorderManager()
    
    recorderManager.onStart(() => {
      this.setData({
        isRecording: true,
        recordingTimer: 0,
      })
      this.startTimer()
    })

    recorderManager.onError((err) => {
      console.error('录音失败', err)
      wx.showToast({
        title: '录音失败',
        icon: 'none',
      })
      this.setData({
        isRecording: false,
      })
      this.stopTimer()
    })

    recorderManager.onStop((res) => {
      this.setData({
        audioUrl: res.tempFilePath,
        audioDuration: res.duration,
        isRecording: false,
      })
      this.stopTimer()
    })

    this.setData({
      recorderManager,
    })
  },

  onUnload() {
    // 页面卸载时停止录音
    if (this.data.isRecording && this.data.recorderManager) {
      this.data.recorderManager.stop()
    }
    this.stopTimer()
  },

  // 文本输入
  onTextInput(e: any) {
    const value = e.detail.value
    if (value.length <= this.data.maxTextLength) {
      this.setData({
        text: value,
        textLength: value.length,
      })
    } else {
      wx.showToast({
        title: `最多输入${this.data.maxTextLength}字`,
        icon: 'none',
      })
    }
  },

  // 图片上传
  async chooseImages() {
    try {
      const res = await wx.chooseMedia({
        count: 9 - this.data.images.length,
        mediaType: ['image'],
        sourceType: ['album', 'camera'],
      })
      
      const tempFiles = res.tempFiles.map((file: any) => file.tempFilePath)
      this.setData({
        images: [...this.data.images, ...tempFiles],
      })
    } catch (err: any) {
      if (err.errMsg !== 'chooseMedia:fail cancel') {
        wx.showToast({
          title: '选择图片失败',
          icon: 'none',
        })
      }
    }
  },

  // 删除图片
  deleteImage(e: any) {
    const index = e.currentTarget.dataset.index
    const images = this.data.images
    images.splice(index, 1)
    this.setData({
      images,
    })
  },

  // 视频上传
  async chooseVideos() {
    const currentCount = this.data.videos.length
    if (currentCount >= 10) {
      wx.showToast({
        title: '最多上传10个视频',
        icon: 'none',
      })
      return
    }

    try {
      const res = await wx.chooseMedia({
        count: 10 - currentCount,
        mediaType: ['video'],
        sourceType: ['album', 'camera'],
        maxDuration: 60,
      })
      
      const tempFiles = res.tempFiles.map((file: any) => file.tempFilePath)
      this.setData({
        videos: [...this.data.videos, ...tempFiles],
      })
    } catch (err: any) {
      if (err.errMsg !== 'chooseMedia:fail cancel') {
        wx.showToast({
          title: '选择视频失败',
          icon: 'none',
        })
      }
    }
  },

  // 删除视频
  deleteVideo(e: any) {
    const index = e.currentTarget.dataset.index
    const videos = this.data.videos
    videos.splice(index, 1)
    this.setData({
      videos,
    })
  },

  // 开始录音
  startRecord() {
    if (this.data.isRecording) {
      return
    }

    if (!this.data.recorderManager) {
      wx.showToast({
        title: '录音管理器未初始化',
        icon: 'none',
      })
      return
    }

    const maxDuration = 30 * 60 * 1000 // 30分钟

    this.data.recorderManager.start({
      duration: maxDuration,
      sampleRate: 16000,
      numberOfChannels: 1,
      encodeBitRate: 96000,
      format: 'mp3',
    })
  },

  // 停止录音
  stopRecord() {
    if (this.data.recorderManager) {
      this.data.recorderManager.stop()
    }
  },

  // 删除音频
  deleteAudio() {
    this.setData({
      audioUrl: '',
      audioDuration: 0,
    })
  },

  // 录音计时器
  startTimer() {
    this.stopTimer() // 先清除之前的计时器
    const timer = setInterval(() => {
      if (!this.data.isRecording) {
        clearInterval(timer)
        return
      }
      this.setData({
        recordingTimer: this.data.recordingTimer + 1,
      })
    }, 1000)
    this.setData({
      timer,
    })
  },

  stopTimer() {
    if (this.data.timer) {
      clearInterval(this.data.timer)
      this.setData({
        timer: null,
      })
    }
  },

  // 格式化时间（秒数转时分秒）
  formatTime(seconds: number): string {
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = seconds % 60
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  },

  // 预览
  showPreview() {
    if (!this.data.text && this.data.images.length === 0 && 
        this.data.videos.length === 0 && !this.data.audioUrl) {
      wx.showToast({
        title: '请先添加内容',
        icon: 'none',
      })
      return
    }
    this.setData({
      showPreview: true,
    })
  },

  // 关闭预览
  closePreview() {
    this.setData({
      showPreview: false,
    })
  },

  // 上传文件到云存储
  async uploadFiles(): Promise<{images: string[], videos: string[], audio: string}> {
    const images: string[] = []
    const videos: string[] = []
    let audio = ''

    // 上传图片
    for (const filePath of this.data.images) {
      const cloudPath = `images/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.jpg`
      try {
        const res = await wx.cloud.uploadFile({
          cloudPath,
          filePath,
        })
        images.push(res.fileID)
      } catch (err) {
        console.error('上传图片失败', err)
      }
    }

    // 上传视频
    for (const filePath of this.data.videos) {
      const cloudPath = `videos/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.mp4`
      try {
        const res = await wx.cloud.uploadFile({
          cloudPath,
          filePath,
        })
        videos.push(res.fileID)
      } catch (err) {
        console.error('上传视频失败', err)
      }
    }

    // 上传音频
    if (this.data.audioUrl) {
      const cloudPath = `audio/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.mp3`
      try {
        const res = await wx.cloud.uploadFile({
          cloudPath,
          filePath: this.data.audioUrl,
        })
        audio = res.fileID
      } catch (err) {
        console.error('上传音频失败', err)
      }
    }

    return { images, videos, audio }
  },

  // 提交
  async onSubmit() {
    if (!this.data.text && this.data.images.length === 0 && 
        this.data.videos.length === 0 && !this.data.audioUrl) {
      wx.showToast({
        title: '请至少添加一项内容',
        icon: 'none',
      })
      return
    }

    wx.showLoading({
      title: '提交中...',
    })

    try {
      // 上传文件到云存储
      const { images, videos, audio } = await this.uploadFiles()

      // 保存数据到云数据库
      const db = wx.cloud.database()
      const res = await db.collection('content').add({
        data: {
          text: this.data.text,
          images,
          videos,
          audio,
          audioDuration: this.data.audioDuration,
          createTime: new Date(),
        },
      })

      // 调用云函数生成二维码
      const qrRes = await wx.cloud.callFunction({
        name: 'generateQRCode',
        data: {
          contentId: res._id,
        },
      })

      wx.hideLoading()

      if (qrRes.result && (qrRes.result as any).code === 0) {
        wx.showToast({
          title: '提交成功',
          icon: 'success',
        })

        // 跳转到查看页面
        setTimeout(() => {
          wx.redirectTo({
            url: `/pages/view/view?id=${res._id}`,
          })
        }, 1500)
      } else {
        throw new Error('生成二维码失败')
      }
    } catch (err: any) {
      wx.hideLoading()
      console.error('提交失败', err)
      wx.showToast({
        title: err.message || '提交失败',
        icon: 'none',
      })
    }
  },
})

