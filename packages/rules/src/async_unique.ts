import { FormKitValidationRule } from '@formkit/validation'

interface AsyncUniqueOptions {
  checkFn: (value: string) => Promise<boolean>
  debounce?: number
}

const asyncUniqueCache = new Map<string, Promise<boolean>>()

const async_unique = function async_unique(
  { value }: any,
  options?: string | AsyncUniqueOptions
): true | Promise<boolean> {
  const stringValue = String(value || '')

  if (!stringValue) {
    return true
  }

  let checkFn: (value: string) => Promise<boolean>
  let debounceMs = 300

  if (typeof options === 'string') {
    throw new Error('async_unique requires an options object with checkFn')
  }

  if (options && typeof options === 'object') {
    checkFn = options.checkFn
    if (options.debounce !== undefined) {
      debounceMs = options.debounce
    }
  } else if ((async_unique as any).checkFn) {
    checkFn = (async_unique as any).checkFn
    if ((async_unique as any).debounce !== undefined) {
      debounceMs = (async_unique as any).debounce
    }
  } else {
    throw new Error('async_unique requires a checkFn option')
  }

  ;(async_unique as any).debounce = debounceMs

  const cacheKey = stringValue
  const cachedPromise = asyncUniqueCache.get(cacheKey)

  if (cachedPromise) {
    return cachedPromise
  }

  const promise = checkFn(stringValue)
  asyncUniqueCache.set(cacheKey, promise)

  promise.finally(() => {
    asyncUniqueCache.delete(cacheKey)
  })

  return promise
} as FormKitValidationRule & {
  checkFn?: (value: string) => Promise<boolean>
  debounce?: number
}

;(async_unique as any).debounce = 300

export default async_unique
