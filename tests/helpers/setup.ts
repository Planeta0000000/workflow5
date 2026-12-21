import { computed, ref, shallowRef, watch, onScopeDispose, readonly } from 'vue'
import { vi } from 'vitest'

// в приложении эти функции подключает Nuxt автоматически, в тестах их даём сами
vi.stubGlobal('computed', computed)
vi.stubGlobal('ref', ref)
vi.stubGlobal('shallowRef', shallowRef)
vi.stubGlobal('watch', watch)
vi.stubGlobal('onScopeDispose', onScopeDispose)
vi.stubGlobal('readonly', readonly)
