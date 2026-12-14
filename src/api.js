export async function api(path, options) {
  const response = await fetch('/api/' + path, options)
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('服务器暂时无法处理请求，请稍后重试（' + response.status + '）。')
  }
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || '请求失败，请刷新页面后重试。')
  return data
}
