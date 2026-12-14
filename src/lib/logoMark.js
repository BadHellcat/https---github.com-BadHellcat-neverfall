/* Company mark only: the hex from the left of the light logo, as a PNG url. */
export const companyMarkUrl = new Promise((resolve, reject) => {
  const img = new Image()
  img.onload = () => {
    const sheet = document.createElement('canvas')
    sheet.width = 2396
    sheet.height = 694
    sheet.getContext('2d').drawImage(img, 0, 0, sheet.width, sheet.height)
    const mark = document.createElement('canvas')
    mark.width = 500
    mark.height = 540
    mark.getContext('2d').drawImage(sheet, 130, 70, 500, 540, 0, 0, mark.width, mark.height)
    resolve(mark.toDataURL())
  }
  img.onerror = reject
  img.src = '/media/logo-light.svg'
})
