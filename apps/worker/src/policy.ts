import type { IndexedPackage } from '@dshhub/contracts'

export function publicationPolicyError(indexed: IndexedPackage) {
  const highRiskFindings = indexed.analysis?.findings.filter(
    (finding) => finding.severity === 'high',
  )
  const declaredHighRisk =
    indexed.manifest.permissions?.shell === true ||
    indexed.manifest.permissions?.installScripts === true
  if (!highRiskFindings?.length && !declaredHighRisk) return undefined

  const reasons = [
    ...(highRiskFindings ?? []).map((finding) => finding.message),
    ...(declaredHighRisk ? ['插件声明了 shell 或安装脚本权限'] : []),
  ]
  return new Error(`安全策略拒绝发布：${reasons.join('；')}`)
}

export function publicationReviewReason(indexed: IndexedPackage) {
  const warnings = indexed.analysis?.findings.filter(
    (finding) => finding.severity === 'warning',
  )
  if (!warnings?.length) return undefined
  return `需要人工审核：${warnings.map((finding) => finding.message).join('；')}`
}
