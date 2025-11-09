// 云函数：生成二维码
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

exports.main = async (event, context) => {
  const { contentId } = event

  if (!contentId) {
    return {
      code: -1,
      message: '缺少contentId参数'
    }
  }

  try {
    // 生成小程序码
    const result = await cloud.openapi.wxacode.getUnlimited({
      scene: contentId,
      page: 'pages/view/view',
      width: 430,
      autoColor: false,
      lineColor: {
        r: 0,
        g: 0,
        b: 0
      },
      isHyaline: false
    })

    if (result.buffer) {
      // 将二维码上传到云存储
      const uploadResult = await cloud.uploadFile({
        cloudPath: `qrcodes/${contentId}-${Date.now()}.png`,
        fileContent: result.buffer,
      })

      return {
        code: 0,
        message: '生成成功',
        qrCodeUrl: uploadResult.fileID,
        contentId: contentId
      }
    } else {
      return {
        code: -1,
        message: '生成二维码失败',
        error: result
      }
    }
  } catch (err) {
    console.error('生成二维码失败', err)
    return {
      code: -1,
      message: '生成二维码失败',
      error: err.message || err
    }
  }
}

