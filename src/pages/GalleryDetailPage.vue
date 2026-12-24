<template>
  <q-layout view="hhh Lpr ffr" @click="headercountdowntimer = false">
    <div v-if="currentMediaitem" class="fixed-full">
      <!-- v-if above is guard to hide all content that would fail if no currentMediaitem is avail -->
      <q-header class="bg-primary text-white">
        <HeaderCountdownTimer
          v-if="headercountdowntimer && !lkResult"
          :duration="configurationStore.configuration.uisettings.AUTOCLOSE_NEW_ITEM_ARRIVED"
          @trigger-timeout="$router.push({ path: '/' })"
        ></HeaderCountdownTimer>
      </q-header>

      <q-dialog v-if="showFilter" v-model="openFilterDialog">
        <q-card style="min-width: 550px; min-height: 400px; max-width: 90vw; max-height: 90vh" flat>
          <!-- TOP BAR -->
          <q-card-section class="row items-center q-pb-none">
            <q-space />
            <div class="text-h6">{{ $t('Choose your filter') }}</div>
            <q-space />
            <q-btn icon="sym_o_close" flat round v-close-popup />
          </q-card-section>

          <!-- MAIN Q-CARD TO LAYOUT THE FILTER DIALOG -->
          <q-card-section>
            <!-- FILTER DIALOG CONTENT -->
            <FilterCards
              v-if="openFilterDialog"
              :id="currentMediaitem.id"
              :available-filter="available_filter"
              @trigger-apply-filter="doApplyFilter"
            ></FilterCards>
          </q-card-section>
        </q-card>
      </q-dialog>

      <q-page-container class="q-pa-none galleryimagedetail full-height">
        <q-page class="full-height">
          <!-- LK guest UI result screen: photo, QR code, print, automatic return home -->
          <LkResult
            v-if="lkResult"
            :item="currentMediaitem"
            :is-processing="processingItemIds.includes(currentMediaitem.id)"
            :qr-urls="qrShareUrls"
            :qr-loading="qrLoading"
            :dialog-open="lkConfirmDelete || showDialogShareActionWithParameters"
            :show-again="lkCanShootAgain"
            :filter="lkFilter"
            :show-share="
              configurationStore.configuration.uisettings.gallery_show_shareprint && configurationStore.configuration.share.sharing_enabled
            "
            @share="doShareAction"
            @filter="lkApplyFilter"
            @again="mainStore.lastAction && invokeAction(mainStore.lastAction)"
            @done="$router.push({ path: '/' })"
          >
            <!-- LK: the guest can delete the photo they just took (its poses go with it, see collection.delete_item) -->
            <template v-if="configurationStore.configuration.uisettings.gallery_show_delete" #secondary>
              <button type="button" class="lk-btn" @click="lkConfirmDelete = true">
                <q-icon name="sym_o_delete" /><span class="lk-detail__label">{{ $t('LK_DELETE_MY_PHOTO') }}</span>
              </button>
            </template>
          </LkResult>
          <!-- LK guest UI gallery detail: the result screen layout with the swipeable album and the album actions -->
          <LkResult
            v-else-if="lkGuestUi"
            :item="currentMediaitem"
            :is-processing="processingItemIds.includes(currentMediaitem.id)"
            :qr-urls="qrShareUrls"
            :qr-loading="qrLoading"
            :show-share="
              configurationStore.configuration.uisettings.gallery_show_shareprint && configurationStore.configuration.share.sharing_enabled
            "
            :title="$t('LK_GALLERY_TITLE')"
            :done-label="$t('LK_BACK_TO_ALBUM')"
            :auto-return="false"
            @share="doShareAction"
            @done="backToAlbum"
          >
            <template #photo>
              <PageCarouselView
                :mediaitem-id="currentMediaitem.id"
                :sliced-images="mediacollectionStore.collection"
                :processing-item-ids="processingItemIds"
                @trigger-changed-item="onCarouselTransition"
              />
              <span class="lk-detail__count">{{
                $t('LABEL_ELEMENT_X_OF_Y', { no: currentMediaitemNumber, total: mediacollectionStore.collection_number_of_items })
              }}</span>
            </template>
            <template #secondary>
              <div class="lk-detail__row">
                <button
                  v-if="configurationStore.configuration.uisettings.gallery_show_delete"
                  type="button"
                  class="lk-btn"
                  :aria-label="$t('BTN_LABEL_GALLERY_DELETE')"
                  @click="lkConfirmDelete = true"
                >
                  <q-icon name="sym_o_delete" /><span class="lk-detail__label">{{ $t('BTN_LABEL_GALLERY_DELETE') }}</span>
                </button>
                <button
                  v-if="configurationStore.configuration.uisettings.gallery_show_download"
                  type="button"
                  class="lk-btn"
                  :aria-label="$t('BTN_LABEL_GALLERY_DOWNLOAD')"
                  @click="openURL(`/sharepage/#?url=${encodeURIComponent(`/media/full/${currentMediaitem.id}?rev=${currentMediaitem.revision}`)}`)"
                >
                  <q-icon name="sym_o_download" /><span class="lk-detail__label">{{ $t('BTN_LABEL_GALLERY_DOWNLOAD') }}</span>
                </button>
              </div>
            </template>
          </LkResult>
          <template v-else-if="itemPresenterMode">
            <MediaItemPreviewViewer
              :item="currentMediaitem"
              :is-processing="processingItemIds.includes(currentMediaitem.id)"
              style="user-select: none"
            />
          </template>
          <template v-else>
            <PageCarouselView
              :mediaitem-id="currentMediaitem.id"
              :sliced-images="mediacollectionStore.collection"
              :processing-item-ids="processingItemIds"
              @trigger-changed-item="onCarouselTransition"
            />
          </template>

          <q-dialog v-if="lkGuestUi" v-model="lkConfirmDelete">
            <q-card>
              <q-card-section class="text-h6">{{ $t('MSG_CONFIRM_DELETE_IMAGE') }}</q-card-section>
              <q-card-section class="q-pt-none">{{ $t('LK_DELETE_DETAIL') }}</q-card-section>
              <q-card-actions align="right">
                <q-btn v-close-popup flat :label="$t('BTN_LABEL_CANCEL')" />
                <q-btn v-close-popup color="primary" :label="$t('BTN_LABEL_DELETE_IMAGE')" @click="doDeleteItem(currentMediaitem.id)" />
              </q-card-actions>
            </q-card>
          </q-dialog>

          <q-page-sticky position="top-right" class="q-ma-lg" v-if="configurationStore.configuration.uisettings.gallery_show_qrcode && !lkGuestUi">
            <PageQrCode
              :urls="qrShareUrls"
              :text-above="configurationStore.configuration.uisettings.qrcode_text_above"
              :text-below="configurationStore.configuration.uisettings.qrcode_text_below"
              :linkQrCodes="configurationStore.configuration.uisettings.qrcode_link_codes"
            />
          </q-page-sticky>

          <PageToolbar
            v-if="!lkGuestUi"
            :item="currentMediaitem"
            :show-filter="configurationStore.configuration.uisettings.gallery_show_filter"
            :enable-filter="filterEnabled(currentMediaitem.media_type)"
            :show-share="
              configurationStore.configuration.uisettings.gallery_show_shareprint && configurationStore.configuration.share.sharing_enabled
            "
            :share-buttons="shareButtons"
            :show-delete="props.itemPresenterMode || configurationStore.configuration.uisettings.gallery_show_delete"
            :show-download="configurationStore.configuration.uisettings.gallery_show_download"
            :image_number="currentMediaitemNumber"
            :images_total="mediacollectionStore.collection_number_of_items"
            :last-action-trigger-button="
              itemPresenterMode && configurationStore.configuration.uisettings.itempresenter_show_trigger_last_action_again
                ? lastActionTriggerButton
                : null
            "
            @trigger-toggle-display-filter="openFilterDialog = !openFilterDialog"
            @trigger-delete-mediaitem="doDeleteItem"
            @trigger-share-action="doShareAction"
            @trigger-action="invokeAction"
          ></PageToolbar>

          <q-dialog v-model="showDialogShareActionWithParameters">
            <PageShareParameters
              :class="{ 'lk-strip-dialog': lkGuestUi && isStrip }"
              :style="lkGuestUi && isStrip ? { '--lk-strip-note': JSON.stringify(t('LK_STRIPS_NOTE')) } : undefined"
              :parameters="configurationStore.configuration.share.actions[shareActionWithParametersConfigIndex].processing.parameters ?? []"
              :parameters_dialog_caption="
                configurationStore.configuration.share.actions[shareActionWithParametersConfigIndex].processing.parameters_dialog_caption ??
                t('Make your choice!')
              "
              :parameters_dialog_action_icon="
                configurationStore.configuration.share.actions[shareActionWithParametersConfigIndex].processing.parameters_dialog_action_icon ??
                'print'
              "
              :parameters_dialog_action_label="
                configurationStore.configuration.share.actions[shareActionWithParametersConfigIndex].processing.parameters_dialog_action_label ?? 'GO'
              "
              :config_index="shareActionWithParametersConfigIndex"
              @trigger-share-action-with-parameters="doShareActionWithParameters"
            >
            </PageShareParameters>
          </q-dialog>
        </q-page>
      </q-page-container>
    </div>
    <div v-else>
      <!-- usually not visible but if page is called with wrong id or the page was not closed after an item is deleted -->
      <ItemNotAvailableError />
    </div>
  </q-layout>
</template>

<script lang="ts">
import { useI18n } from 'vue-i18n'
</script>

<script setup lang="ts">
import type { TriggerSchema } from '@/types/trigger-schema'
import { useMainStore } from '@/stores/main-store'
import { useConfigurationStore } from '@/stores/configuration-store'
import { useMediacollectionStore } from '@/stores/mediacollection-store'
import { ref, onBeforeMount, onBeforeUnmount, computed, onMounted, watch } from 'vue'
import { default as PageShareParameters } from '@/components/mediaviewer/PageShareParameters.vue'
import { default as PageToolbar } from '@/components/mediaviewer/PageToolbar.vue'
import { default as HeaderCountdownTimer } from '@/components/mediaviewer/HeaderCountdownTimer.vue'
import { default as FilterCards } from '@/components/mediaviewer/FilterCards.vue'
import { default as PageQrCode } from '@/components/mediaviewer/PageQrCode.vue'
import { default as PageCarouselView } from '@/components/mediaviewer/PageCarouselView.vue'
import ItemNotAvailableError from '@/components/ItemNotAvailableError.vue'
import { useRouter, useRoute } from 'vue-router'
import { useQuasar, openURL } from 'quasar'
import { type ShareSchema } from '@/components/ShareTriggerButtons.vue'
import { remoteProcedureCall, _fetch } from '@/util/fetch_api.js'
import { watchDebounced } from '@vueuse/core'
import { default as MediaItemPreviewViewer } from '@/components/MediaItemPreviewViewer.vue'
import LkResult from '@/components/lkbooth/LkResult.vue'
import { actionTypeOf } from '@/components/lkbooth/lkbooth'
import { LK_FILTERS, type LkFilter } from '@/components/lkbooth/lkFilters'
import { useIsStrip } from '@/components/lkbooth/useIsStrip'

const { t } = useI18n()
const $q = useQuasar()
const route = useRoute('mediaviewer')
const router = useRouter()
const mainStore = useMainStore()
const configurationStore = useConfigurationStore()
const mediacollectionStore = useMediacollectionStore()
const selectedMediaitemId = ref<string | null>(null)
const openFilterDialog = ref(false)
const headercountdowntimer = ref(false) // likely not used here, move to newitempresenter and approval...
const pendingFilters = ref<string[]>([])
const processingItemIds = computed(() => pendingFilters.value)
let unmounted = false
const showDialogShareActionWithParameters = ref(false)
const shareActionWithParametersConfigIndex = ref(0)
const available_filter = ref<string[]>([])
const qrShareUrls = ref<string[]>([])
const qrLoading = ref(false)
const props = defineProps<{
  startTimer: boolean
  itemPresenterMode?: boolean
}>()

onBeforeMount(() => {
  selectedMediaitemId.value = route.params.id as string
  getAvailableFilter()
})
watch(route, to => {
  selectedMediaitemId.value = to.params.id as string
})
onMounted(() => {
  headercountdowntimer.value = props.startTimer
})
onBeforeUnmount(() => {
  unmounted = true
})
const onCarouselTransition = (newMediaitemId: string | number) => {
  selectedMediaitemId.value = newMediaitemId as string
}
const lkGuestUi = computed(() => configurationStore.configuration.uisettings.lkbooth_guest_ui === true)
const lkConfirmDelete = ref(false)
// Back to the album without stacking a new history entry: the gallery's own back button
// (router.back) would otherwise reopen this photo, and loop between album and photo.
const backToAlbum = () => {
  const previous = window.history.state?.back
  if (typeof previous === 'string' && previous.endsWith('/gallery')) router.back()
  else void router.replace({ path: '/gallery' })
}
const lkResult = computed(() => props.itemPresenterMode && configurationStore.configuration.uisettings.lkbooth_guest_ui === true)
// the frame of the last photo may be gone (new frame pack sent during the event)
const lkCanShootAgain = computed(() => {
  const { uisettings, actions } = configurationStore.configuration
  const trigger = mainStore.lastAction
  if (!trigger || !uisettings.itempresenter_show_trigger_last_action_again) return false
  const action = actions[actionTypeOf(trigger) as keyof typeof actions]?.[trigger.config_index]
  return action?.trigger.ui_trigger.show_button === true && action.trigger.ui_trigger.title === trigger.title
})
// look of the photo just taken, colors first; null when it cannot be changed (videos, filters switched off or not installed)
const lkAppliedFilter = ref<LkFilter>(LK_FILTERS[0])
const lkFilter = computed(() => {
  const offered = configurationStore.configuration.uisettings.gallery_show_filter && LK_FILTERS.every(f => available_filter.value.includes(f))
  return offered && ['image', 'collage'].includes(currentMediaitem.value?.media_type ?? '') ? lkAppliedFilter.value : null
})
const lkApplyFilter = async (filter: LkFilter) => {
  const id = currentMediaitem.value?.id
  if (id && (await doApplyFilter(id, filter)) && currentMediaitem.value?.id === id) lkAppliedFilter.value = filter
}
watch(selectedMediaitemId, () => (lkAppliedFilter.value = LK_FILTERS[0]))
const currentMediaitem = computed(() => (selectedMediaitemId.value ? getMediaitemById(selectedMediaitemId.value) : null))
// strip sheet: the copies dialog says one print = 2 strips and counts for 2
const isStrip = useIsStrip(() => currentMediaitem.value)

const lastActionTriggerButton = computed<TriggerSchema | null>(() => {
  return mainStore.lastAction
    ? {
        title: t('Take one more!'),
        show_button: true,
        icon: mainStore.lastAction.icon,
        use_custom_color: mainStore.lastAction.use_custom_color,
        custom_color: mainStore.lastAction.custom_color,
        action: mainStore.lastAction.action,
        config_index: mainStore.lastAction.config_index,
      }
    : null
})
// LK: another photo is shown: its QR code is loaded below, never leave the previous photo's code next to it
watch(
  () => currentMediaitem.value?.id,
  () => {
    qrLoading.value ||= qrShareUrls.value.length > 0
    qrShareUrls.value = []
  }
)
watchDebounced(
  currentMediaitem,
  async () => {
    const id = currentMediaitem.value?.id
    if (!id) return

    try {
      const response = await _fetch(`/api/share/download/${id}`)
      if (!response.ok) {
        throw `Error: ${response.status} ${response.statusText}`
      }
      const urls = await response.json()
      if (currentMediaitem.value?.id !== id) return // answer for a photo that is no longer shown
      qrShareUrls.value = urls
      qrLoading.value = false
    } catch (error) {
      console.warn(error)
      if (currentMediaitem.value?.id === id) qrLoading.value = false
    }
  },

  { debounce: 600 }
)

const currentMediaitemNumber = computed(() => {
  return mediacollectionStore.collection.findIndex(mediaitem => mediaitem.id == selectedMediaitemId.value) + 1
})
const showFilter = computed(() => {
  // LK: the look is chosen on the result screen, by the guests of the photo; in the album anyone could change it
  if (!currentMediaitem.value || lkGuestUi.value) return false
  return configurationStore.configuration.uisettings.gallery_show_filter && filterEnabled(currentMediaitem.value.media_type)
})
const shareButtons = computed(() => {
  const result: ShareSchema[] = []

  const share_config = configurationStore.configuration.share.actions
  share_config.forEach((action, index: number) => {
    const trigger: ShareSchema = {
      config_index: index,
      handles_images_only: action.handles_images_only ?? false,
      show_button: action.trigger.ui_trigger.show_button,
      title: action.trigger.ui_trigger.title,
      icon: action.trigger.ui_trigger.icon,
    }

    result.push(trigger)
  })

  return result
})
const getMediaitemById = (id: string) => {
  return mediacollectionStore.collection.find(mediaitem => mediaitem.id == id)
}

const filterEnabled = (media_type: string) => {
  return ['image'].includes(media_type)
}

const getAvailableFilter = async () => {
  try {
    const response = await _fetch('/api/filter/')

    available_filter.value = await response.json()
    console.log(available_filter.value)
  } catch (error) {
    console.warn(error)
  }
}
const doApplyFilter = async (id: string, filter: string) => {
  // close filter dialog
  openFilterDialog.value = false
  if (pendingFilters.value.includes(id)) return false

  pendingFilters.value.push(id)

  try {
    const response = await _fetch(`/api/filter/${id}?filter=${encodeURIComponent(filter)}`, { method: 'PATCH' })
    if (!response.ok) {
      throw new Error('Server returned ' + response.status)
    }
    return true
  } catch (err) {
    console.error(err)

    if (!unmounted) {
      const msg = err instanceof Error ? err.message : String(err)
      $q.notify({
        message: msg,
        caption: t('Request Error!'),
        color: 'negative',
      })
    }
    return false
  } finally {
    if (!unmounted) pendingFilters.value = pendingFilters.value.filter(pendingId => pendingId !== id)
  }
}
const doDeleteItem = (id: string) => {
  selectedMediaitemId.value = null
  mediacollectionStore.deleteItem(id)
  // LK result screen: home (back would reopen the capture flow); gallery: back to the album
  if (lkResult.value) router.push({ path: '/' })
  else router.back()
}
const doShareAction = (config_index: number) => {
  console.log('doShareAction', selectedMediaitemId.value, config_index)

  const askUserForInput = configurationStore.configuration.share.actions[config_index].processing.ask_user_for_parameter_input
  if (askUserForInput) {
    // advanced share, user input is requested, so show a dialog for the config_index that was already chosen by button click
    shareActionWithParametersConfigIndex.value = config_index
    showDialogShareActionWithParameters.value = true
  } else {
    // there are no parameters from user required here -> go on and use default values without further questions
    void doShareActionWithParameters(config_index)
  }
}
const doShareActionWithParameters = async (config_index: number, input_data?: unknown) => {
  showDialogShareActionWithParameters.value = false
  console.warn(selectedMediaitemId.value, config_index, input_data)
  console.log(JSON.stringify(input_data))
  try {
    const response = await _fetch(`/api/share/actions/${selectedMediaitemId.value}/${config_index}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input_data),
    })
    console.log(response)
    if (!response.ok) {
      // LK: a failed print command is already announced by the server in plain words (share.process_failed)
      const body = await response.json().catch(() => null)
      if (body?.detail === 'Share command failed.') return
      throw new Error(`Network error:${response.status} ${response.statusText}`)
    }
  } catch (error) {
    console.error(error)
    const msg = error instanceof Error ? error.message : String(error)
    $q.notify({
      message: msg,
      caption: t('Request Error!'),
      color: 'negative',
    })
  }
}
const invokeAction = (trigger: TriggerSchema) => {
  remoteProcedureCall(`/api/${trigger.action}/${trigger.config_index}`)
}
</script>

<style scoped lang="scss">
@use '@/css/lkbooth.scss' as lk;
@use '@/components/lkbooth/lk-step.scss';

// LK gallery detail: position counter on the photo, album actions as one row of secondary buttons
.lk-detail__count {
  position: absolute;
  left: 12px;
  bottom: 12px;
  z-index: 1;
  padding: 6px 10px;
  background: lk.$lk-ink;
  color: lk.$lk-paper;
  font: 700 lk.fl(18px, 14px)/1 lk.$lk-mono;
}
.lk-detail__row {
  display: flex;
  flex-wrap: wrap;
  gap: lk.fl(16px, 10px);

  .lk-btn {
    flex: 1 1 0;
    justify-content: center;
    padding: 0 12px;
    font-size: lk.fl(18px, 15px);
    white-space: nowrap;

    .q-icon {
      font-size: 28px;
    }
  }
}
// short landscape screens (1024x600...): the album actions shrink to icons on one row
@media (orientation: landscape) and (max-height: 760px) {
  .lk-detail__row {
    flex-wrap: nowrap;

    .lk-btn {
      padding: 0;
    }
  }
  .lk-detail__label {
    display: none;
  }
}
</style>
