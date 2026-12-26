<script setup>
    import { useI18n } from '../../i18n/index.js';
    import { CARD_COLUMN_OPTIONS, CARD_PAGE_SIZE_OPTIONS } from '../../utils/card-layout.js';

    const props = defineProps({
        itemsPerPage: { type: Number, default: 20 },
        columns: { type: Number, default: 3 },
        showColumns: { type: Boolean, default: true },
        pageSizeOptions: { type: Array, default: () => CARD_PAGE_SIZE_OPTIONS },
        columnOptions: { type: Array, default: () => CARD_COLUMN_OPTIONS },
    });

    const emit = defineEmits(['update:itemsPerPage', 'update:columns']);
    const { t } = useI18n();

    const handlePageSizeChange = (event) => {
        const value = parseInt(event.target.value, 10);
        if (Number.isNaN(value)) return;
        emit('update:itemsPerPage', value);
    };

    const handleColumnsChange = (event) => {
        const value = parseInt(event.target.value, 10);
        if (Number.isNaN(value)) return;
        emit('update:columns', value);
    };
</script>

<template>
    <div
        class="flex shrink-0 flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400"
    >
        <label class="flex items-center gap-1">
            <span class="whitespace-nowrap">{{ t('common.perPage') }}</span>
            <select
                :value="itemsPerPage"
                class="form-select misub-radius-md border-gray-300 bg-gray-50 py-1 pl-2 pr-6 text-xs dark:border-gray-600 dark:bg-gray-900"
                @change="handlePageSizeChange"
            >
                <option v-for="option in pageSizeOptions" :key="option" :value="option">
                    {{ option === -1 ? t('common.all') : option }}
                </option>
            </select>
        </label>
        <label v-if="showColumns" class="flex items-center gap-1">
            <span class="whitespace-nowrap">{{ t('common.perRow') }}</span>
            <select
                :value="columns"
                class="form-select misub-radius-md border-gray-300 bg-gray-50 py-1 pl-2 pr-6 text-xs dark:border-gray-600 dark:bg-gray-900"
                @change="handleColumnsChange"
            >
                <option v-for="option in columnOptions" :key="option" :value="option">
                    {{ option }}
                </option>
            </select>
        </label>
    </div>
</template>
