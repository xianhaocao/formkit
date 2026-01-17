import type { FormKitValidationRule } from '@formkit/validation'

/**
 * Determine if the current field's value is unique (e.g., check against an API).
 * This is an async validation rule.
 * 
 * @param resolver - A function that returns a Promise resolving to a boolean
 * @param message - Optional custom message
 * @example
 * ```ts
 * // In your component:
 * const isUnique = createIsUnique(async (value) => {
 *   const response = await fetch(`/api/check-username?username=${value}`)
 *   return response.json()
 * })
 * 
 * // In your FormKit validation:
 * validation={[isUnique]}
 * ```
 */
export function createIsUnique(
  resolver: (value: any, node: FormKitNode) => Promise<boolean>,
  message?: string
): FormKitValidationRule {
  const rule: FormKitValidationRule = async function isUnique(node) {
    const value = node.value
    if (value === undefined || value === null || value === '') {
      return true
    }
    return resolver(value, node)
  }
  
  rule.ruleName = 'is_unique'
  rule.skipEmpty = false
  rule.blocking = true
  
  return rule
}

export default createIsUnique
