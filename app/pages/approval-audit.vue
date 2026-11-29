<script setup lang="ts">
import type { ApprovalAuditEntry } from "~~/shared/approval-audit";
import { gatewayApi } from "@/utils/gateway-api";

definePageMeta({ layout: false });
const items = ref<ApprovalAuditEntry[]>([]);
const status = ref("");
const nextBeforeId = ref<number | null>(null);
const loading = ref(false);
const error = ref(false);
async function load(more = false) {
  if (loading.value) return;
  loading.value = true;
  error.value = false;
  try {
    const result = await gatewayApi<{ items: ApprovalAuditEntry[]; nextBeforeId: number | null }>(
      "/api/approvals",
      { query: { status: status.value || undefined, beforeId: more ? nextBeforeId.value : undefined } },
    );
    items.value = more ? [...items.value, ...result.items] : result.items;
    nextBeforeId.value = result.nextBeforeId;
  } catch {
    error.value = true;
  } finally {
    loading.value = false;
  }
}
onMounted(() => void load());
</script>

<template>
  <main class="h-[100dvh] overflow-auto bg-canvas-soft p-4 text-ink">
    <div class="mx-auto max-w-5xl space-y-4">
      <NuxtLink to="/" class="underline">← Codex Gateway</NuxtLink>
      <h1 class="text-xl font-semibold">Approval Audit</h1>
      <p class="text-sm">Observed Guardian reviews only. Action details may contain sensitive data.</p>
      <div class="flex flex-wrap gap-3">
        <select v-model="status" :disabled="loading" class="rounded border p-2" @change="load()">
          <option value="">All statuses</option>
          <option value="inProgress">In progress</option>
          <option value="approved">Approved</option>
          <option value="denied">Denied</option>
          <option value="timedOut">Timed out</option>
          <option value="aborted">Aborted</option>
        </select>
        <button class="rounded border px-3" :disabled="loading" @click="load()">Refresh</button>
      </div>
      <p v-if="error" role="alert">Could not load approval audit.</p>
      <p v-if="!loading && !error && items.length === 0">No observed reviews.</p>
      <article v-for="item in items" :key="item.id" class="space-y-2 rounded border p-3">
        <div class="flex flex-wrap justify-between gap-2">
          <strong>{{ item.status }} · {{ item.riskLevel ?? "Unknown risk" }}</strong>
          <time>{{ new Date(item.startedAtMs).toLocaleString() }}</time>
        </div>
        <p class="break-all text-sm">Host {{ item.hostId }} · Thread {{ item.threadId }}</p>
        <details>
          <summary>Review {{ item.reviewId }}</summary>
          <pre class="whitespace-pre-wrap break-all text-sm">{{ JSON.stringify(item.details, null, 2) }}</pre>
        </details>
      </article>
      <button v-if="nextBeforeId !== null" class="rounded border p-2" :disabled="loading" @click="load(true)">
        Load more
      </button>
    </div>
  </main>
</template>
