import { primitive } from '../core/HudSpriteCache';
import * as THREE from 'three';
import { VisualizationStep } from '../types';
import { createEnergyArc, createHudBadge } from '../core/HudSpriteCache';
import {
  generateAdvancedSearchSteps,
  renderAdvancedSearch,
} from './advancedSearching';

export function generateSortingAndSearchingSteps(
  algorithm: string,
  rawInput: number[],
  detailed = true
): VisualizationStep[] {
  const arr = rawInput.length > 0 ? [...rawInput] : [5, 3, 8, 4, 2, 7, 1, 6];

  switch (algorithm) {
    case 'bubble':
      return genBubbleSort(arr, detailed);
    case 'quick':
      return genQuickSort(arr, detailed);
    case 'merge':
      return genMergeSort(arr, detailed);
    case 'heap':
      return genHeapSort(arr, detailed);
    case 'insertion':
      return genInsertionSort(arr, detailed);
    case 'selection':
      return genSelectionSort(arr, detailed);
    case 'binary':
      return genBinarySearch(arr, detailed);
    case 'linear':
      return genLinearSearch(arr, detailed);
    case 'skiplist':
    case 'hash-table':
    case 'kmp':
      return generateAdvancedSearchSteps(algorithm);
    default:
      return genBubbleSort(arr, detailed);
  }
}

function genBubbleSort(input: number[], detailed: boolean): VisualizationStep[] {
  const a = [...input];
  const n = a.length;
  const steps: VisualizationStep[] = [];
  let comparisons = 0;
  let swaps = 0;

  steps.push({
    type: 'array-bars',
    subType: 'bubble',
    data: [...a],
    comparing: [],
    swapping: [],
    sorted: [],
    tracePhase: 'init',
    traceVars: [
      { name: 'n', value: String(n), highlight: true },
      { name: 'comparisons', value: '0' },
      { name: 'swaps', value: '0' },
    ],
    description: `初始化冒泡排序序列 (${n} 个元素)，准备从左向右逐对扫描`,
    metrics: { 比较次数: 0, 交换次数: 0, 已归位: `0/${n}` },
  });

  for (let i = 0; i < n - 1; i++) {
    const sorted = Array.from({ length: i }, (_, k) => n - 1 - k);
    let swappedInPass = false;

    if (detailed) {
      steps.push({
        type: 'array-bars',
        subType: 'bubble',
        data: [...a],
        comparing: [],
        swapping: [],
        sorted,
        range: [0, n - 1 - i],
        tracePhase: 'loop-outer',
        traceVars: [
          { name: 'i', value: String(i), highlight: true },
          { name: 'n - 1 - i', value: String(n - 1 - i), highlight: true },
          { name: 'swapped', value: 'false' },
        ],
        description: `进入第 ${i + 1} 轮外层循环 (i=${i})，待扫描区间 [0..${n - 1 - i}]，重置 swapped = false`,
        metrics: { 比较次数: comparisons, 交换次数: swaps, 已归位: `${i}/${n}` },
      });
    }

    for (let j = 0; j < n - i - 1; j++) {
      if (detailed) {
        steps.push({
          type: 'array-bars',
          subType: 'bubble',
          data: [...a],
          comparing: [j, j + 1],
          swapping: [],
          sorted,
          range: [0, n - 1 - i],
          tracePhase: 'loop-inner',
          traceVars: [
            { name: 'i', value: String(i) },
            { name: 'j', value: String(j), highlight: true },
            { name: '区间上限', value: String(n - 1 - i) },
          ],
          description: `内层扫描指针推进：j = ${j}，准备对比 a[${j}] 与 a[${j + 1}]`,
          metrics: { 比较次数: comparisons, 交换次数: swaps, 已归位: `${i}/${n}` },
        });
      }

      comparisons++;
      const passed = a[j] > a[j + 1];
      steps.push({
        type: 'array-bars',
        subType: 'bubble',
        data: [...a],
        comparing: [j, j + 1],
        swapping: [],
        sorted,
        range: [0, n - 1 - i],
        tracePhase: 'condition',
        branchResult: {
          expr: `a[${j}](${a[j]}) > a[${j + 1}](${a[j + 1]})`,
          passed,
        },
        traceVars: [
          { name: 'i, j', value: `i=${i}, j=${j}`, highlight: true },
          { name: `a[${j}]`, value: String(a[j]), highlight: true },
          { name: `a[${j + 1}]`, value: String(a[j + 1]), highlight: true },
          { name: 'a[j] > a[j+1]', value: passed ? 'true' : 'false', highlight: passed },
        ],
        description: `第 ${i + 1} 轮：判断 a[${j}]=${a[j]} > a[${j + 1}]=${a[j + 1]} ⇒ ${passed ? '成立，需交换' : '不成立，保持顺序'}`,
        metrics: { 比较次数: comparisons, 交换次数: swaps, 已归位: `${i}/${n}` },
      });

      if (passed) {
        swaps++;
        swappedInPass = true;
        [a[j], a[j + 1]] = [a[j + 1], a[j]];
        steps.push({
          type: 'array-bars',
          subType: 'bubble',
          data: [...a],
          comparing: [],
          swapping: [j, j + 1],
          swapPair: [j, j + 1],
          sorted,
          range: [0, n - 1 - i],
          tracePhase: 'swap',
          traceVars: [
            { name: 'i, j', value: `i=${i}, j=${j}` },
            { name: 'swap', value: `[${j}] ↔ [${j + 1}]`, highlight: true },
            { name: 'swapped', value: 'true', highlight: true },
            { name: '总交换', value: String(swaps) },
          ],
          description: `${a[j + 1]} 比 ${a[j]} 大，交换两项。现在第 ${j + 1}、${j + 2} 项是 ${a[j]}、${a[j + 1]}。`,
          metrics: { 比较次数: comparisons, 交换次数: swaps, 已归位: `${i}/${n}` },
        });
      }
    }

    if (!swappedInPass) {
      steps.push({
        type: 'array-bars',
        subType: 'bubble',
        data: [...a],
        comparing: [],
        swapping: [],
        sorted: Array.from({ length: n }, (_, k) => k),
        tracePhase: 'done',
        branchResult: { expr: '!swapped (本轮零交换)', passed: true },
        traceVars: [
          { name: 'i', value: String(i) },
          { name: 'swapped', value: 'false (提前终止)', highlight: true },
          { name: '比较/交换', value: `${comparisons} / ${swaps}` },
        ],
        description: `第 ${i + 1} 轮零交换，触发 if (!swapped) break 提前收敛！`,
        metrics: { 比较次数: comparisons, 交换次数: swaps, 已归位: `${n}/${n}` },
      });
      return steps;
    }
  }

  steps.push({
    type: 'array-bars',
    subType: 'bubble',
    data: [...a],
    comparing: [],
    swapping: [],
    sorted: Array.from({ length: n }, (_, k) => k),
    tracePhase: 'done',
    traceVars: [
      { name: '已归位', value: `${n}/${n}`, highlight: true },
      { name: '比较次数', value: String(comparisons) },
      { name: '交换次数', value: String(swaps) },
    ],
    description: `冒泡排序完成！共执行 ${comparisons} 次比较、${swaps} 次交换`,
    metrics: { 比较次数: comparisons, 交换次数: swaps, 已归位: `${n}/${n}` },
  });
  return steps;
}

function genQuickSort(input: number[], detailed: boolean): VisualizationStep[] {
  const a = [...input];
  const n = a.length;
  const steps: VisualizationStep[] = [];
  const sortedSet = new Set<number>();
  let comparisons = 0;
  let swaps = 0;

  steps.push({
    type: 'array-bars',
    subType: 'quick',
    data: [...a],
    comparing: [],
    swapping: [],
    sorted: [],
    tracePhase: 'init',
    traceVars: [
      { name: 'low..high', value: `0..${n - 1}`, highlight: true },
      { name: '比较次数', value: '0' },
      { name: '交换次数', value: '0' },
    ],
    description: `初始化快速排序：采用分治基准划分 (Pivot Partition)`,
    metrics: { 比较次数: 0, 交换次数: 0, 已锁定基准: 0 },
  });

  function partition(low: number, high: number): number {
    const pivot = a[high];
    let i = low - 1;

    steps.push({
      type: 'array-bars',
      subType: 'quick',
      data: [...a],
      comparing: [high],
      swapping: [],
      sorted: Array.from(sortedSet),
      range: [low, high],
      pivotIndex: high,
      tracePhase: 'pivot',
      traceVars: [
        { name: 'low..high', value: `[${low}..${high}]`, highlight: true },
        { name: 'pivot', value: `a[${high}] = ${pivot}`, highlight: true },
        { name: 'i', value: String(i) },
      ],
      description: `分区 [${low}..${high}]：选取右端 a[${high}]=${pivot} 为基准值 Pivot，左区边界 i=${i}`,
      metrics: { 基准值: pivot, 区间: `[${low}, ${high}]`, 比较次数: comparisons },
    });

    for (let j = low; j < high; j++) {
      if (detailed) {
        steps.push({
          type: 'array-bars',
          subType: 'quick',
          data: [...a],
          comparing: [j, high],
          swapping: [],
          sorted: Array.from(sortedSet),
          range: [low, high],
          pivotIndex: high,
          tracePhase: 'loop-inner',
          traceVars: [
            { name: 'i', value: String(i) },
            { name: 'j', value: String(j), highlight: true },
            { name: 'pivot', value: String(pivot) },
          ],
          description: `for 循环推进扫描指针 j=${j}（当前左区右界 i=${i}）`,
          metrics: { 基准值: pivot, 比较次数: comparisons, 交换次数: swaps },
        });
      }

      comparisons++;
      const passed = a[j] < pivot;
      steps.push({
        type: 'array-bars',
        subType: 'quick',
        data: [...a],
        comparing: [j, high],
        swapping: [],
        sorted: Array.from(sortedSet),
        range: [low, high],
        pivotIndex: high,
        tracePhase: 'condition',
        branchResult: { expr: `a[${j}](${a[j]}) < pivot(${pivot})`, passed },
        traceVars: [
          { name: 'i, j', value: `i=${i}, j=${j}`, highlight: true },
          { name: `a[${j}]`, value: String(a[j]), highlight: true },
          { name: 'pivot', value: String(pivot) },
          { name: 'a[j] < pivot', value: passed ? 'true' : 'false', highlight: passed },
        ],
        description: `判定 a[${j}]=${a[j]} < pivot(${pivot}) ⇒ ${passed ? '成立，扩充小于区' : '跳过，留置大于等于区'}`,
        metrics: { 基准值: pivot, 比较次数: comparisons, 交换次数: swaps },
      });

      if (passed) {
        i++;
        if (i !== j) {
          swaps++;
          [a[i], a[j]] = [a[j], a[i]];
          steps.push({
            type: 'array-bars',
            subType: 'quick',
            data: [...a],
            comparing: [high],
            swapping: [i, j],
            swapPair: [i, j],
            sorted: Array.from(sortedSet),
            range: [low, high],
            pivotIndex: high,
            tracePhase: 'swap',
            traceVars: [
              { name: 'i', value: String(i), highlight: true },
              { name: 'swap', value: `[${i}] ↔ [${j}]`, highlight: true },
              { name: 'pivot', value: String(pivot) },
            ],
            description: `i 前移至 ${i}，交换 a[${i}] 与 a[${j}] 扩充左半小于区`,
            metrics: { 基准值: pivot, 比较次数: comparisons, 交换次数: swaps },
          });
        }
      }
    }

    if (i + 1 !== high) {
      swaps++;
      [a[i + 1], a[high]] = [a[high], a[i + 1]];
    }
    sortedSet.add(i + 1);
    steps.push({
      type: 'array-bars',
      subType: 'quick',
      data: [...a],
      comparing: [],
      swapping: i + 1 !== high ? [i + 1, high] : [],
      swapPair: i + 1 !== high ? [i + 1, high] : undefined,
      sorted: Array.from(sortedSet),
      range: [low, high],
      pivotIndex: i + 1,
      tracePhase: 'update',
      traceVars: [
        { name: 'pivot归位', value: `idx = ${i + 1}`, highlight: true },
        { name: '值', value: String(pivot) },
        { name: '比较/交换', value: `${comparisons} / ${swaps}` },
      ],
      description: `基准值 ${pivot} 归位至最终索引 ${i + 1}（左侧全小、右侧全大）`,
      metrics: { 基准归位: i + 1, 比较次数: comparisons, 交换次数: swaps },
    });
    return i + 1;
  }

  function sort(low: number, high: number) {
    if (low < high) {
      const pi = partition(low, high);
      if (detailed) {
        steps.push({
          type: 'array-bars',
          subType: 'quick',
          data: [...a],
          comparing: [],
          swapping: [],
          sorted: Array.from(sortedSet),
          range: [low, high],
          pivotIndex: pi,
          tracePhase: 'recurse',
          traceVars: [
            { name: '左分治', value: `[${low}..${pi - 1}]`, highlight: true },
            { name: '右分治', value: `[${pi + 1}..${high}]`, highlight: true },
          ],
          description: `分治递归：切分为左子区间 [${low}..${pi - 1}] 与右子区间 [${pi + 1}..${high}]`,
          metrics: { 基准归位: pi, 比较次数: comparisons, 交换次数: swaps },
        });
      }
      sort(low, pi - 1);
      sort(pi + 1, high);
    } else if (low === high) {
      sortedSet.add(low);
    }
  }

  sort(0, n - 1);

  steps.push({
    type: 'array-bars',
    subType: 'quick',
    data: [...a],
    comparing: [],
    swapping: [],
    sorted: Array.from({ length: n }, (_, k) => k),
    tracePhase: 'done',
    traceVars: [
      { name: '已归位', value: `${n}/${n}`, highlight: true },
      { name: '比较次数', value: String(comparisons) },
      { name: '交换次数', value: String(swaps) },
    ],
    description: `快速排序完成！所有元素均通过基准分治归位`,
    metrics: { 比较次数: comparisons, 交换次数: swaps, 已锁定基准: n },
  });

  return steps;
}

function genMergeSort(input: number[], detailed: boolean): VisualizationStep[] {
  const a = [...input];
  const n = a.length;
  const steps: VisualizationStep[] = [];
  let ops = 0;

  steps.push({
    type: 'array-bars',
    subType: 'merge',
    data: [...a],
    comparing: [],
    swapping: [],
    sorted: [],
    tracePhase: 'init',
    traceVars: [
      { name: 'l..r', value: `0..${n - 1}`, highlight: true },
      { name: '归并写入', value: '0' },
    ],
    description: `初始化归并排序：自顶向下折半拆分，自底向上有序合并`,
    metrics: { 序列长度: n, 归并写入: 0 },
  });

  function mergeSort(l: number, r: number) {
    if (l >= r) return;
    const m = Math.floor((l + r) / 2);
    if (detailed) {
      steps.push({
        type: 'array-bars',
        subType: 'merge',
        data: [...a],
        comparing: [l, r],
        swapping: [],
        sorted: [],
        range: [l, r],
        midIndex: m,
        tracePhase: 'recurse',
        traceVars: [
          { name: '区间 [l, r]', value: `[${l}, ${r}]`, highlight: true },
          { name: '中点 m', value: String(m), highlight: true },
        ],
        description: `分治拆分 [${l}..${r}] → 左半 [${l}..${m}] 与右半 [${m + 1}..${r}]`,
        metrics: { 拆分中点: m, 归并写入: ops },
      });
    }
    mergeSort(l, m);
    mergeSort(m + 1, r);

    const left = a.slice(l, m + 1);
    const right = a.slice(m + 1, r + 1);
    let i = 0,
      j = 0,
      k = l;

    steps.push({
      type: 'array-bars',
      subType: 'merge',
      data: [...a],
      comparing: [l, r],
      swapping: [],
      sorted: [],
      range: [l, r],
      tracePhase: 'loop-outer',
      traceVars: [
        { name: 'left[]', value: `[${left.join(',')}]`, highlight: true },
        { name: 'right[]', value: `[${right.join(',')}]`, highlight: true },
        { name: 'k', value: String(k) },
      ],
      description: `准备归并左子区间 [${l}..${m}] 与右子区间 [${m + 1}..${r}]`,
      metrics: { 左区间: `[${l},${m}]`, 右区间: `[${m + 1},${r}]`, 归并写入: ops },
    });

    while (i < left.length && j < right.length) {
      const takeLeft = left[i] <= right[j];
      if (detailed) {
        steps.push({
          type: 'array-bars',
          subType: 'merge',
          data: [...a],
          comparing: [l + i, m + 1 + j].filter((idx) => idx >= l && idx <= r),
          swapping: [],
          sorted: [],
          range: [l, r],
          tracePhase: 'condition',
          branchResult: {
            expr: `left[${i}](${left[i]}) <= right[${j}](${right[j]})`,
            passed: takeLeft,
          },
          traceVars: [
            { name: 'i, j', value: `i=${i}, j=${j}`, highlight: true },
            { name: 'left[i]', value: String(left[i]) },
            { name: 'right[j]', value: String(right[j]) },
          ],
          description: `双指针比较 left[${i}]=${left[i]} 与 right[${j}]=${right[j]} ⇒ 择小取${takeLeft ? '左' : '右'}`,
          metrics: { 当前写入索引: k, 归并写入: ops },
        });
      }

      ops++;
      if (takeLeft) {
        a[k] = left[i++];
      } else {
        a[k] = right[j++];
      }
      steps.push({
        type: 'array-bars',
        subType: 'merge',
        data: [...a],
        comparing: [],
        swapping: [k],
        sorted: [],
        range: [l, r],
        tracePhase: 'assign',
        traceVars: [
          { name: 'k', value: String(k), highlight: true },
          { name: `arr[${k}]`, value: String(a[k]), highlight: true },
          { name: '归并写入', value: String(ops) },
        ],
        description: `写入有序元素 arr[${k}] = ${a[k]}`,
        metrics: { 当前写入索引: k, 写入值: a[k], 归并写入: ops },
      });
      k++;
    }

    while (i < left.length) {
      ops++;
      a[k] = left[i++];
      steps.push({
        type: 'array-bars',
        subType: 'merge',
        data: [...a],
        comparing: [],
        swapping: [k],
        sorted: [],
        range: [l, r],
        tracePhase: 'update',
        traceVars: [
          { name: 'k', value: String(k), highlight: true },
          { name: `arr[${k}]`, value: String(a[k]), highlight: true },
          { name: '来源', value: 'left 余项' },
        ],
        description: `追加左半剩余有序元素 arr[${k}] = ${a[k]}`,
        metrics: { 当前写入索引: k, 写入值: a[k], 归并写入: ops },
      });
      k++;
    }

    while (j < right.length) {
      ops++;
      a[k] = right[j++];
      steps.push({
        type: 'array-bars',
        subType: 'merge',
        data: [...a],
        comparing: [],
        swapping: [k],
        sorted: [],
        range: [l, r],
        tracePhase: 'update',
        traceVars: [
          { name: 'k', value: String(k), highlight: true },
          { name: `arr[${k}]`, value: String(a[k]), highlight: true },
          { name: '来源', value: 'right 余项' },
        ],
        description: `追加右半剩余有序元素 arr[${k}] = ${a[k]}`,
        metrics: { 当前写入索引: k, 写入值: a[k], 归并写入: ops },
      });
      k++;
    }
  }

  mergeSort(0, n - 1);

  steps.push({
    type: 'array-bars',
    subType: 'merge',
    data: [...a],
    comparing: [],
    swapping: [],
    sorted: Array.from({ length: n }, (_, idx) => idx),
    tracePhase: 'done',
    traceVars: [
      { name: '序列长度', value: String(n), highlight: true },
      { name: '归并写入', value: String(ops) },
    ],
    description: `归并排序完成！整体区间 [0..${n - 1}] 已稳定归并有序`,
    metrics: { 序列长度: n, 归并写入: ops, 稳定性: '稳定' },
  });

  return steps;
}

function genHeapSort(input: number[], detailed: boolean): VisualizationStep[] {
  const a = [...input];
  const n = a.length;
  const steps: VisualizationStep[] = [];
  const sorted: number[] = [];
  let swaps = 0;

  steps.push({
    type: 'array-bars',
    subType: 'heap',
    data: [...a],
    comparing: [],
    swapping: [],
    sorted: [],
    heapSize: n,
    tracePhase: 'init',
    traceVars: [
      { name: 'heapSize', value: String(n), highlight: true },
      { name: '阶段', value: 'Floyd 建堆' },
    ],
    description: `初始化堆排序：先从 ⌊n/2⌋-1 自底向上构建大顶堆 (Max-Heap)`,
    metrics: { 堆大小: n, 交换次数: 0, 阶段: '建堆阶段' },
  });

  function heapify(size: number, root: number, phase: string) {
    let largest = root;
    const left = 2 * root + 1;
    const right = 2 * root + 2;

    if (left < size) {
      const passed = a[left] > a[largest];
      steps.push({
        type: 'array-bars',
        subType: 'heap',
        data: [...a],
        comparing: [largest, left],
        swapping: [],
        sorted: [...sorted],
        heapSize: size,
        tracePhase: 'condition',
        branchResult: { expr: `a[${left}](${a[left]}) > a[${largest}](${a[largest]})`, passed },
        traceVars: [
          { name: 'root / l', value: `${root} / ${left}`, highlight: true },
          { name: 'largest', value: String(passed ? left : largest), highlight: true },
          { name: 'heapSize', value: String(size) },
        ],
        description: `${phase}：比较父节点 a[${root}]=${a[root]} 与左孩子 a[${left}]=${a[left]}`,
        metrics: { 堆大小: size, 父节点: root, 交换次数: swaps },
      });
      if (passed) largest = left;
    }

    if (right < size) {
      const passed = a[right] > a[largest];
      steps.push({
        type: 'array-bars',
        subType: 'heap',
        data: [...a],
        comparing: [largest, right],
        swapping: [],
        sorted: [...sorted],
        heapSize: size,
        tracePhase: 'condition',
        branchResult: { expr: `a[${right}](${a[right]}) > a[${largest}](${a[largest]})`, passed },
        traceVars: [
          { name: 'largest / r', value: `${largest} / ${right}`, highlight: true },
          { name: 'heapSize', value: String(size) },
        ],
        description: `${phase}：比较当前最大候选 a[${largest}]=${a[largest]} 与右孩子 a[${right}]=${a[right]}`,
        metrics: { 堆大小: size, 最大候选: largest, 交换次数: swaps },
      });
      if (passed) largest = right;
    }

    if (largest !== root) {
      swaps++;
      [a[root], a[largest]] = [a[largest], a[root]];
      steps.push({
        type: 'array-bars',
        subType: 'heap',
        data: [...a],
        comparing: [],
        swapping: [root, largest],
        swapPair: [root, largest],
        sorted: [...sorted],
        heapSize: size,
        tracePhase: 'swap',
        traceVars: [
          { name: '下滤交换', value: `[${root}] ↔ [${largest}]`, highlight: true },
          { name: '交换次数', value: String(swaps) },
        ],
        description: `下滤调整：交换父节点 a[${root}] 与较大孩子 a[${largest}]，继续向下修复堆序`,
        metrics: { 堆大小: size, 交换次数: swaps, 阶段: phase },
      });
      heapify(size, largest, phase);
    }
  }

  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    heapify(n, i, '自底向上建堆');
  }

  for (let i = n - 1; i > 0; i--) {
    if (detailed) {
      steps.push({
        type: 'array-bars',
        subType: 'heap',
        data: [...a],
        comparing: [0, i],
        swapping: [],
        sorted: [...sorted],
        heapSize: i + 1,
        tracePhase: 'loop-outer',
        traceVars: [
          { name: 'i (堆尾)', value: String(i), highlight: true },
          { name: '堆顶 a[0]', value: String(a[0]), highlight: true },
        ],
        description: `大顶堆就绪，准备将堆顶最大值 a[0]=${a[0]} 交换到有序区边界 i=${i}`,
        metrics: { 堆大小: i + 1, 交换次数: swaps, 阶段: '弹出极值' },
      });
    }

    swaps++;
    [a[0], a[i]] = [a[i], a[0]];
    sorted.push(i);
    steps.push({
      type: 'array-bars',
      subType: 'heap',
      data: [...a],
      comparing: [],
      swapping: [0, i],
      swapPair: [0, i],
      sorted: [...sorted],
      heapSize: i,
      tracePhase: 'update',
      traceVars: [
        { name: '弹出归位', value: `a[${i}] = ${a[i]}`, highlight: true },
        { name: '剩余堆大小', value: String(i), highlight: true },
      ],
      description: `弹出堆顶最大值 ${a[i]} 与末尾索引 ${i} 交换并锁定归位`,
      metrics: { 堆顶弹出值: a[i], 剩余堆大小: i, 交换次数: swaps },
    });
    heapify(i, 0, '下滤重建堆');
  }

  sorted.push(0);
  steps.push({
    type: 'array-bars',
    subType: 'heap',
    data: [...a],
    comparing: [],
    swapping: [],
    sorted: Array.from({ length: n }, (_, k) => k),
    heapSize: 0,
    tracePhase: 'done',
    traceVars: [
      { name: '状态', value: '已完成', highlight: true },
      { name: '交换次数', value: String(swaps) },
    ],
    description: `堆排序完成！所有元素均通过大顶堆原地弹出归位`,
    metrics: { 堆大小: 0, 交换次数: swaps, 状态: '完成' },
  });

  return steps;
}

function genInsertionSort(input: number[], detailed: boolean): VisualizationStep[] {
  const a = [...input];
  const n = a.length;
  const steps: VisualizationStep[] = [];
  let shifts = 0;

  steps.push({
    type: 'array-bars',
    subType: 'insertion',
    data: [...a],
    comparing: [],
    swapping: [],
    sorted: [0],
    tracePhase: 'init',
    traceVars: [
      { name: '有序前缀', value: `[0..0] (a[0]=${a[0]})`, highlight: true },
      { name: '平移次数', value: '0' },
    ],
    description: `初始化插入排序：默认首元素 a[0]=${a[0]} 构成初始有序区`,
    metrics: { 有序区长度: 1, 平移次数: 0 },
  });

  for (let i = 1; i < n; i++) {
    const key = a[i];
    let j = i - 1;

    steps.push({
      type: 'array-bars',
      subType: 'insertion',
      data: [...a],
      comparing: [i],
      swapping: [],
      sorted: Array.from({ length: i }, (_, k) => k),
      tracePhase: 'loop-outer',
      traceVars: [
        { name: 'i', value: String(i), highlight: true },
        { name: 'key', value: `a[${i}] = ${key}`, highlight: true },
        { name: 'j', value: String(j) },
      ],
      description: `提取待插入牌 key = a[${i}] = ${key}，准备向左扫描有序区 [0..${i - 1}]`,
      metrics: { 待插元素: key, 有序区长度: i, 平移次数: shifts },
    });

    while (j >= 0) {
      const passed = a[j] > key;
      if (detailed) {
        steps.push({
          type: 'array-bars',
          subType: 'insertion',
          data: [...a],
          comparing: [j, j + 1],
          swapping: [],
          sorted: Array.from({ length: i }, (_, k) => k),
          tracePhase: 'condition',
          branchResult: { expr: `a[${j}](${a[j]}) > key(${key})`, passed },
          traceVars: [
            { name: 'j', value: String(j), highlight: true },
            { name: 'key', value: String(key) },
            { name: 'a[j] > key', value: passed ? 'true' : 'false', highlight: passed },
          ],
          description: `判定 a[${j}]=${a[j]} > key(${key}) ⇒ ${passed ? '成立，右移元素腾位' : '终止内循环，找到插入槽位'}`,
          metrics: { 待插元素: key, 扫描位置: j, 平移次数: shifts },
        });
      }
      if (!passed) break;

      shifts++;
      a[j + 1] = a[j];
      steps.push({
        type: 'array-bars',
        subType: 'insertion',
        data: [...a],
        comparing: [j],
        swapping: [j, j + 1],
        sorted: Array.from({ length: i }, (_, k) => k),
        tracePhase: 'swap',
        traceVars: [
          { name: '右移操作', value: `a[${j + 1}] ← a[${j}](${a[j]})`, highlight: true },
          { name: 'j--', value: String(j - 1) },
          { name: '平移次数', value: String(shifts) },
        ],
        description: `a[${j}]=${a[j]} > ${key}，向右平移至索引 ${j + 1}`,
        metrics: { 待插元素: key, 扫描位置: j, 平移次数: shifts },
      });
      j--;
    }

    a[j + 1] = key;
    steps.push({
      type: 'array-bars',
      subType: 'insertion',
      data: [...a],
      comparing: [],
      swapping: [j + 1],
      sorted: Array.from({ length: i + 1 }, (_, k) => k),
      tracePhase: 'assign',
      traceVars: [
        { name: `a[${j + 1}]`, value: String(key), highlight: true },
        { name: '有序长度', value: `${i + 1}/${n}` },
      ],
      description: `将 key=${key} 插入到有序槽位 a[${j + 1}]`,
      metrics: { 插入位置: j + 1, 有序区长度: i + 1, 平移次数: shifts },
    });
  }

  steps.push({
    type: 'array-bars',
    subType: 'insertion',
    data: [...a],
    comparing: [],
    swapping: [],
    sorted: Array.from({ length: n }, (_, k) => k),
    tracePhase: 'done',
    traceVars: [
      { name: '有序长度', value: `${n}/${n}`, highlight: true },
      { name: '平移次数', value: String(shifts) },
    ],
    description: `插入排序完成！全序列已构建为完整有序序列`,
    metrics: { 有序区长度: n, 平移次数: shifts, 状态: '完成' },
  });
  return steps;
}

function genSelectionSort(input: number[], detailed: boolean): VisualizationStep[] {
  const a = [...input];
  const n = a.length;
  const steps: VisualizationStep[] = [];
  let comparisons = 0;

  steps.push({
    type: 'array-bars',
    subType: 'selection',
    data: [...a],
    comparing: [],
    swapping: [],
    sorted: [],
    tracePhase: 'init',
    traceVars: [
      { name: 'n', value: String(n), highlight: true },
      { name: '比较次数', value: '0' },
    ],
    description: `初始化选择排序：每轮扫描未排序区挑选最小值归位`,
    metrics: { 比较次数: 0, 已归位: `0/${n}` },
  });

  for (let i = 0; i < n - 1; i++) {
    let minIdx = i;
    const sorted = Array.from({ length: i }, (_, k) => k);

    if (detailed) {
      steps.push({
        type: 'array-bars',
        subType: 'selection',
        data: [...a],
        comparing: [i],
        swapping: [],
        sorted,
        tracePhase: 'loop-outer',
        traceVars: [
          { name: 'i', value: String(i), highlight: true },
          { name: 'minIdx', value: `${minIdx} (${a[minIdx]})`, highlight: true },
        ],
        description: `进入第 ${i + 1} 轮 (i=${i})，初设最小值下标 minIdx = ${i}`,
        metrics: { 当前最小索引: minIdx, 当前最小值: a[minIdx], 比较次数: comparisons },
      });
    }

    for (let j = i + 1; j < n; j++) {
      if (detailed) {
        steps.push({
          type: 'array-bars',
          subType: 'selection',
          data: [...a],
          comparing: [minIdx, j],
          swapping: [],
          sorted,
          tracePhase: 'loop-inner',
          traceVars: [
            { name: 'i, j', value: `i=${i}, j=${j}`, highlight: true },
            { name: 'minIdx', value: `${minIdx} (${a[minIdx]})` },
          ],
          description: `内层扫描推进 j = ${j}`,
          metrics: { 当前最小索引: minIdx, 当前最小值: a[minIdx], 比较次数: comparisons },
        });
      }

      comparisons++;
      const passed = a[j] < a[minIdx];
      steps.push({
        type: 'array-bars',
        subType: 'selection',
        data: [...a],
        comparing: [minIdx, j],
        swapping: [],
        sorted,
        tracePhase: 'condition',
        branchResult: { expr: `a[${j}](${a[j]}) < a[${minIdx}](${a[minIdx]})`, passed },
        traceVars: [
          { name: 'j', value: String(j), highlight: true },
          { name: 'minIdx', value: `${passed ? j : minIdx}`, highlight: passed },
          { name: '最小值', value: String(passed ? a[j] : a[minIdx]) },
        ],
        description: `比较候选 a[${j}]=${a[j]} < 当前最小 a[${minIdx}]=${a[minIdx]} ⇒ ${passed ? `更新 minIdx=${j}` : '维持 minIdx'}`,
        metrics: { 当前最小索引: passed ? j : minIdx, 当前最小值: passed ? a[j] : a[minIdx], 比较次数: comparisons },
      });
      if (passed) {
        minIdx = j;
      }
    }

    const didSwap = minIdx !== i;
    if (didSwap) {
      [a[i], a[minIdx]] = [a[minIdx], a[i]];
    }
    steps.push({
      type: 'array-bars',
      subType: 'selection',
      data: [...a],
      comparing: [],
      swapping: didSwap ? [i, minIdx] : [i],
      swapPair: didSwap ? [i, minIdx] : undefined,
      sorted: Array.from({ length: i + 1 }, (_, k) => k),
      tracePhase: 'swap',
      traceVars: [
        { name: '交换位置', value: didSwap ? `[${i}] ↔ [${minIdx}]` : `[${i}] 原地锁定`, highlight: true },
        { name: '归位值', value: String(a[i]), highlight: true },
      ],
      description: `将本轮最小值 ${a[i]} 交换锁定至前端位置 a[${i}]`,
      metrics: { 归位值: a[i], 比较次数: comparisons, 已归位: `${i + 1}/${n}` },
    });
  }

  steps.push({
    type: 'array-bars',
    subType: 'selection',
    data: [...a],
    comparing: [],
    swapping: [],
    sorted: Array.from({ length: n }, (_, k) => k),
    tracePhase: 'done',
    traceVars: [
      { name: '已归位', value: `${n}/${n}`, highlight: true },
      { name: '比较次数', value: String(comparisons) },
    ],
    description: `选择排序完成！共比较 ${comparisons} 次，仅执行 O(n) 次交换`,
    metrics: { 比较次数: comparisons, 已归位: `${n}/${n}`, 状态: '完成' },
  });
  return steps;
}

function genBinarySearch(input: number[], detailed: boolean): VisualizationStep[] {
  const a = [...input].sort((x, y) => x - y);
  const n = a.length;
  const targetIdx = Math.max(0, Math.min(n - 1, Math.floor(n * 0.68)));
  const target = a[targetIdx];
  const steps: VisualizationStep[] = [];

  let left = 0;
  let right = n - 1;
  let round = 0;

  steps.push({
    type: 'array-bars',
    subType: 'binary',
    data: [...a],
    comparing: [],
    swapping: [],
    sorted: [],
    range: [left, right],
    target,
    tracePhase: 'init',
    traceVars: [
      { name: 'target', value: String(target), highlight: true },
      { name: 'left', value: String(left), highlight: true },
      { name: 'right', value: String(right), highlight: true },
    ],
    description: `二分查找初始化：单调升序序列，目标值 Target = ${target}，闭区间 [${left}, ${right}]`,
    metrics: { 目标值: target, 左边界L: left, 右边界R: right },
  });

  while (left <= right) {
    round++;
    const mid = Math.floor((left + right) / 2);

    if (detailed) {
      steps.push({
        type: 'array-bars',
        subType: 'binary',
        data: [...a],
        comparing: [mid],
        swapping: [],
        sorted: [],
        range: [left, right],
        midIndex: mid,
        target,
        tracePhase: 'loop-outer',
        traceVars: [
          { name: 'left..right', value: `[${left}, ${right}]`, highlight: true },
          { name: 'mid', value: `${mid} (a[${mid}]=${a[mid]})`, highlight: true },
          { name: 'target', value: String(target) },
        ],
        description: `第 ${round} 次进入 while (left <= right)：计算中点 mid = ${mid}`,
        metrics: { 目标值: target, 区间: `[${left}, ${right}]`, 中点值: a[mid] },
      });
    }

    const hit = a[mid] === target;
    steps.push({
      type: 'array-bars',
      subType: 'binary',
      data: [...a],
      comparing: [mid],
      swapping: [],
      sorted: [],
      range: [left, right],
      midIndex: mid,
      target,
      tracePhase: 'condition',
      branchResult: { expr: `a[${mid}](${a[mid]}) == target(${target})`, passed: hit },
      traceVars: [
        { name: `a[${mid}]`, value: String(a[mid]), highlight: true },
        { name: 'target', value: String(target), highlight: true },
        { name: '区间', value: `[${left}, ${right}]` },
      ],
      description: `探测 a[${mid}]=${a[mid]} 与目标值 ${target} ⇒ ${hit ? '相等命中！' : a[mid] < target ? '偏小，需丢弃左半区' : '偏大，需丢弃右半区'}`,
      metrics: { 目标值: target, 区间: `[${left}, ${right}]`, 中点值: a[mid] },
    });

    if (hit) {
      steps.push({
        type: 'array-bars',
        subType: 'binary',
        data: [...a],
        comparing: [],
        swapping: [],
        sorted: [mid],
        range: [mid, mid],
        midIndex: mid,
        target,
        tracePhase: 'done',
        traceVars: [
          { name: 'return mid', value: String(mid), highlight: true },
          { name: 'target', value: String(target) },
          { name: '探测轮数', value: String(round) },
        ],
        description: `命中目标！return mid = ${mid}，仅耗时 ${round} 次折半探测`,
        metrics: { 命中索引: mid, 目标值: target, 探测轮数: round },
      });
      break;
    } else if (a[mid] < target) {
      left = mid + 1;
      steps.push({
        type: 'array-bars',
        subType: 'binary',
        data: [...a],
        comparing: [],
        swapping: [],
        sorted: [],
        range: [left, right],
        target,
        tracePhase: 'assign',
        traceVars: [
          { name: 'left (更新)', value: `${mid} + 1 = ${left}`, highlight: true },
          { name: 'right', value: String(right) },
          { name: '新区间', value: `[${left}, ${right}]` },
        ],
        description: `a[${mid}] < ${target}，执行 left = mid + 1 = ${left}，左半区间剪枝`,
        metrics: { 目标值: target, 新区间: `[${left}, ${right}]`, 探测轮数: round },
      });
    } else {
      right = mid - 1;
      steps.push({
        type: 'array-bars',
        subType: 'binary',
        data: [...a],
        comparing: [],
        swapping: [],
        sorted: [],
        range: [left, right],
        target,
        tracePhase: 'assign',
        traceVars: [
          { name: 'left', value: String(left) },
          { name: 'right (更新)', value: `${mid} - 1 = ${right}`, highlight: true },
          { name: '新区间', value: `[${left}, ${right}]` },
        ],
        description: `a[${mid}] > ${target}，执行 right = mid - 1 = ${right}，右半区间剪枝`,
        metrics: { 目标值: target, 新区间: `[${left}, ${right}]`, 探测轮数: round },
      });
    }
  }

  return steps;
}

function genLinearSearch(input: number[], detailed: boolean): VisualizationStep[] {
  const a = [...input];
  const n = a.length;
  const targetIdx = Math.max(0, Math.min(n - 1, Math.floor(n * 0.65)));
  const target = a[targetIdx];
  const steps: VisualizationStep[] = [];

  steps.push({
    type: 'array-bars',
    subType: 'linear',
    data: [...a],
    comparing: [],
    swapping: [],
    sorted: [],
    target,
    tracePhase: 'init',
    traceVars: [
      { name: 'target', value: String(target), highlight: true },
      { name: 'n', value: String(n) },
    ],
    description: `线性查找：从索引 0 开始逐个寻找目标值 Target = ${target}`,
    metrics: { 目标值: target, 当前索引: '-', 已扫描: 0 },
  });

  for (let i = 0; i < n; i++) {
    if (detailed) {
      steps.push({
        type: 'array-bars',
        subType: 'linear',
        data: [...a],
        comparing: [i],
        swapping: [],
        sorted: [],
        range: [i, n - 1],
        target,
        tracePhase: 'loop-inner',
        traceVars: [
          { name: 'i', value: String(i), highlight: true },
          { name: 'target', value: String(target) },
        ],
        description: `for 循环游标推进至 i = ${i}`,
        metrics: { 目标值: target, 当前索引: i, 已扫描: i + 1 },
      });
    }

    const hit = a[i] === target;
    steps.push({
      type: 'array-bars',
      subType: 'linear',
      data: [...a],
      comparing: [i],
      swapping: [],
      sorted: [],
      range: [i, n - 1],
      target,
      tracePhase: 'condition',
      branchResult: { expr: `a[${i}](${a[i]}) == target(${target})`, passed: hit },
      traceVars: [
        { name: 'i', value: String(i), highlight: true },
        { name: `a[${i}]`, value: String(a[i]), highlight: true },
        { name: 'target', value: String(target) },
      ],
      description: `检验 a[${i}]=${a[i]} == ${target} ⇒ ${hit ? '匹配成功！' : '不匹配，继续向右'}`,
      metrics: { 目标值: target, 当前索引: i, 已扫描: i + 1 },
    });

    if (hit) {
      steps.push({
        type: 'array-bars',
        subType: 'linear',
        data: [...a],
        comparing: [],
        swapping: [],
        sorted: [i],
        range: [i, i],
        target,
        tracePhase: 'done',
        traceVars: [
          { name: 'return i', value: String(i), highlight: true },
          { name: '扫描次数', value: String(i + 1) },
        ],
        description: `查找成功！return ${i}（共扫描 ${i + 1} 个元素）`,
        metrics: { 命中索引: i, 目标值: target, 扫描次数: i + 1 },
      });
      break;
    }
  }

  return steps;
}

/**
 * Renders 3D Pillars for Sorting & Searching with smooth arc-swap tweening,
 * overhead comparison laser arcs, search range window boxes, and heap beams.
 */
export function renderSortingAndSearching(
  group: THREE.Group,
  step: VisualizationStep
) {
  if (
    step.type === 'search-skiplist' ||
    step.type === 'search-hashtable' ||
    step.type === 'search-kmp'
  ) {
    renderAdvancedSearch(group, step);
    return;
  }

  const data: number[] = step.data || [];
  const n = data.length;
  if (n === 0) return;

  const maxValue = Math.max(...data, 1);
  const spacing = Math.min(2.1, 17.5 / Math.max(n, 1));
  const barRadius = Math.min(0.55, spacing * 0.34);
  const totalWidth = (n - 1) * spacing;
  group.userData.arrayStage = true;
  const maxHeight = 6.2;

  // 1. Obsidian stage platform
  const stageGeo = new THREE.BoxGeometry(totalWidth + 4.5, 0.28, 5.2);
  const stageMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.75,
    roughness: 0.25,
  });
  const stage = new THREE.Mesh(stageGeo, stageMat);
  stage.position.set(0, -0.14, 0);
  stage.receiveShadow = true;
  group.add(stage);

  // Subtle active range box for binary search / quick sort / merge sort
  if (Array.isArray(step.range) && step.range.length === 2) {
    const [rStart, rEnd] = step.range;
    if (rStart <= rEnd && rStart >= 0 && rEnd < n) {
      const x1 = rStart * spacing - totalWidth / 2;
      const x2 = rEnd * spacing - totalWidth / 2;
      const boxW = Math.max(x2 - x1 + spacing * 0.9, spacing * 0.9);
      const rangeGeo = new THREE.BoxGeometry(boxW, maxHeight + 1.2, 2.2);
      const rangeMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.06,
        wireframe: false,
      });
      const rangeMesh = new THREE.Mesh(rangeGeo, rangeMat);
      rangeMesh.position.set((x1 + x2) / 2, (maxHeight + 1.2) / 2, 0);
      group.add(rangeMesh);

      const edges = new THREE.EdgesGeometry(rangeGeo);
      const line = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.32 })
      );
      line.position.copy(rangeMesh.position);
      group.add(line);
    }
  }

  const topPositions: THREE.Vector3[] = [];
  const swapPair =
    Array.isArray(step.swapPair) && step.swapPair.length === 2 && step.swapPair[0] !== step.swapPair[1]
      ? step.swapPair
      : null;

  data.forEach((value, idx) => {
    const height = Math.max(0.55, (value / maxValue) * maxHeight);
    const x = idx * spacing - totalWidth / 2;
    topPositions.push(new THREE.Vector3(x, height, 0));

    const pillarGroup = new THREE.Group();
    pillarGroup.position.set(x, 0, 0);

    // 阶段 3：真实弧线换位补间（仅交换的两个柱体沿前后双弧线平滑交叉换位）
    if (swapPair && (idx === swapPair[0] || idx === swapPair[1])) {
      const otherIdx = idx === swapPair[0] ? swapPair[1] : swapPair[0];
      const fromX = otherIdx * spacing - totalWidth / 2;
      pillarGroup.position.x = fromX;
      pillarGroup.userData.tweenArc = {
        fromX,
        toX: x,
        arcZ: idx < otherIdx ? 1.25 : -1.25,
        duration: 360,
      };
    }

    const isSorted = step.sorted?.includes(idx);
    const isSwapping = step.swapping?.includes(idx);
    const isComparing = step.comparing?.includes(idx);
    const isExcluded =
      (step.subType === 'binary' || step.subType === 'linear') &&
      Array.isArray(step.range) &&
      (idx < step.range[0] || idx > step.range[1]) &&
      !isSorted;

    let colorHex = 0x6366f1;
    let badgeBorder = '#818cf8';
    let emissiveIntensity = 0.25;

    if (isSorted) {
      colorHex = 0x10b981;
      badgeBorder = '#34d399';
      emissiveIntensity = 0.65;
    } else if (isSwapping) {
      colorHex = 0xf97316;
      badgeBorder = '#fdba74';
      emissiveIntensity = 0.8;
    } else if (isComparing) {
      colorHex = 0xf59e0b;
      badgeBorder = '#fbbf24';
      emissiveIntensity = 0.75;
    } else if (isExcluded) {
      colorHex = 0x334155;
      badgeBorder = '#475569';
      emissiveIntensity = 0.05;
    } else if (
      step.subType === 'binary' &&
      Array.isArray(step.range) &&
      idx >= step.range[0] &&
      idx <= step.range[1]
    ) {
      colorHex = 0x0ea5e9;
      badgeBorder = '#38bdf8';
      emissiveIntensity = 0.4;
    }

    // Main cylinder pillar (relative x = 0 inside pillarGroup)
    const barGeo = primitive('gradient-pillar', () => {
      const geometry = new THREE.CylinderGeometry(0.9, 1, 1, 32, 6);
      const colors = [];
      const positions = geometry.getAttribute('position');
      for (let k = 0; k < positions.count; k++) {
        const shade = 0.32 + 0.68 * (positions.getY(k) + 0.5);
        colors.push(shade, shade, Math.min(1, shade + 0.09));
      }
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      return geometry;
    });
    const barMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity,
      vertexColors: true,
      metalness: 0.38,
      roughness: 0.22,
      transparent: isExcluded,
      opacity: isExcluded ? 0.45 : 0.96,
    });
    const bar = new THREE.Mesh(barGeo, barMat);
    bar.scale.set(barRadius, height, barRadius);
    bar.position.set(0, height / 2, 0);
    bar.castShadow = true;
    bar.receiveShadow = true;
    if (isComparing || isSwapping) {
      bar.userData.pulseGlow = true;
      bar.userData.baseEmissive = emissiveIntensity;
      bar.userData.phaseOffset = idx * 0.7;
    }
    pillarGroup.add(bar);

    // Glowing top cap disc
    const capGeo = primitive('cap', () => new THREE.CylinderGeometry(0.92, 0.92, 0.1, 32));
    const capMat = new THREE.MeshBasicMaterial({
      color: isComparing || isSwapping || isSorted ? 0xffffff : colorHex,
    });
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.scale.set(barRadius, 1, barRadius);
    cap.position.set(0, height + 0.05, 0);
    pillarGroup.add(cap);

    // Base halo ring
    const ringGeo = primitive('ring', () => new THREE.RingGeometry(1.05, 1.4, 32));
    const ringMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: isComparing || isSwapping || isSorted ? 0.75 : 0.25,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.scale.setScalar(barRadius);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.02, 0);
    pillarGroup.add(ring);

    // Top value badge
    const active = isComparing || isSwapping;
    const width = Math.min(spacing * 0.79, active ? 1.65 : 1.48);
    const badge = createHudBadge([0, height + 0.86, 0], {
      text: String(value), borderColor: badgeBorder,
      fontSize: 84, scale: [width, width * 0.62],
    });
    badge.renderOrder = active ? 15 : 11;
    pillarGroup.add(badge);

    // Index labels belong to slots, even during a swap.
    const marker = step.pivotIndex === idx ? '基准' : step.midIndex === idx ? '中点'
      : isSorted ? '✓' : isSwapping ? '↔' : isComparing ? '◆' : '';
    group.add(createHudBadge([x, -0.5, 1], {
      text: marker ? marker + ' ' + idx : '[' + idx + ']',
      borderColor: active || marker ? badgeBorder : '#475569',
      textColor: active || marker ? '#ffffff' : '#cbd5e1',
      scale: [width, width * 0.52],
    }));
    const rim = new THREE.Mesh(primitive('rim', () => new THREE.TorusGeometry(0.87, 0.085, 8, 32)), new THREE.MeshBasicMaterial({
        color: active ? 0xffedd5 : badgeBorder, transparent: true, opacity: active ? 1 : 0.64,
      }));
    rim.scale.setScalar(barRadius);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = height + 0.05;
    pillarGroup.add(rim);
    const contact = new THREE.Mesh(primitive('contact', () => new THREE.CircleGeometry(1.55, 32)),
      new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.58, depthWrite: false }));
    contact.scale.setScalar(barRadius);
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = 0.01;
    pillarGroup.add(contact);

    group.add(pillarGroup);
  });

  // 2. Overhead energy arc connecting active comparing/swapping pairs
  const activeIndices: number[] =
    step.swapping?.length === 2
      ? step.swapping
      : step.comparing?.length === 2
      ? step.comparing
      : [];

  if (activeIndices.length === 2) {
    const [i1, i2] = activeIndices;
    if (topPositions[i1] && topPositions[i2]) {
      const arcColor = step.swapping?.length === 2 ? 0xf97316 : 0xfbbf24;
      const start = topPositions[i1].clone().add(new THREE.Vector3(0, 0.15, 0));
      const end = topPositions[i2].clone().add(new THREE.Vector3(0, 0.15, 0));
      const arc = createEnergyArc(start, end, 1.6, arcColor, 0.075, 0.92);
      group.add(arc);
      if (i1 !== i2) {
        const lhs = data[i1], rhs = data[i2];
        const operation = swapPair ? rhs + ' ↔ ' + lhs
          : lhs + (lhs < rhs ? ' < ' : lhs > rhs ? ' > ' : ' = ') + rhs;
        group.add(createHudBadge([(start.x + end.x) / 2, maxHeight + 2.35, 0], {
          text: operation, borderColor: swapPair ? '#fdba74' : '#fde68a',
          scale: [3.3, 0.91],
        }));
      }
    }
  }

  // 3. For Heap Sort: draw binary tree parent-child links in the active heap
  if (step.subType === 'heap' && typeof step.heapSize === 'number') {
    for (let i = 0; i < step.heapSize; i++) {
      const left = 2 * i + 1;
      const right = 2 * i + 2;
      if (left < step.heapSize && topPositions[i] && topPositions[left]) {
        const beam = createEnergyArc(
          topPositions[i],
          topPositions[left],
          0.8,
          0x38bdf8,
          0.03,
          0.35
        );
        group.add(beam);
      }
      if (right < step.heapSize && topPositions[i] && topPositions[right]) {
        const beam = createEnergyArc(
          topPositions[i],
          topPositions[right],
          0.8,
          0x38bdf8,
          0.03,
          0.35
        );
        group.add(beam);
      }
    }
  }
}
