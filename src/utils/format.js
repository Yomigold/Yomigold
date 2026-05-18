export const formatNaira = (amount) => {
  if (amount === null || amount === undefined || amount === '') return '₦0'
  const num = parseFloat(amount)
  if (isNaN(num)) return '₦0'
  return '₦' + Math.round(num).toLocaleString('en-NG')
}

export const formatDate = (dateStr) => {
  if (!dateStr) return '—'
  try {
    const date = new Date(dateStr + 'T12:00:00')
    const day = date.getDate().toString().padStart(2, '0')
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
    const month = months[date.getMonth()]
    const year = date.getFullYear().toString().slice(2)
    return `${day} ${month} ${year}`
  } catch {
    return dateStr
  }
}

export const generateRef = (prefix) => {
  const num = Math.floor(Math.random() * 90000) + 10000
  return `${prefix}${num}`
}

export const todayStr = () => new Date().toISOString().split('T')[0]

export const sum = (arr, key) =>
  arr.reduce((acc, item) => acc + (parseFloat(item[key]) || 0), 0)
