// Simplified diagrams of the case study systems.
// Drawn twice from this one description: in 3D (src/scene) and as static SVG (SystemDiagram.astro).
import type { Lang } from '../lib/cv';

type Kind = 'service' | 'db' | 'queue' | 'external';
type Label = string | Record<Lang, string>;
export interface SystemNode { id: string; kind: Kind; x: number; z: number; label: Label }
export interface System { at: [x: number, z: number]; nodes: SystemNode[]; edges: [from: string, to: string][] }

const n = (id: string, kind: Kind, x: number, z: number, label: Label): SystemNode => ({ id, kind, x, z, label });

/** Keys are project ids (file names in src/data/projects). */
export const systems: Record<string, System> = {
  'payment-platform': {
    at: [-8, 4],
    nodes: [
      n('merchant', 'external', -4.2, -1.9, { en: 'Partner', vi: 'Đối tác' }),
      n('api', 'service', -1.4, -1.9, 'Payment API'),
      n('queue', 'queue', 1.4, -1.9, 'RabbitMQ'),
      n('worker', 'service', 4.2, -1.9, 'Worker'),
      n('bank', 'external', 4.2, 1.9, { en: 'Bank', vi: 'Ngân hàng' }),
      n('recon', 'service', 1.4, 1.9, { en: 'Reconciliation', vi: 'Đối soát' }),
      n('db', 'db', -1.4, 1.9, 'PostgreSQL'),
      n('cache', 'db', -4.2, 1.9, 'Redis'),
    ],
    edges: [['merchant', 'api'], ['api', 'cache'], ['api', 'queue'], ['queue', 'worker'], ['worker', 'bank'], ['bank', 'recon'], ['recon', 'db'], ['api', 'db']],
  },
  'collateral-management': {
    at: [5, -9],
    nodes: [
      n('job', 'service', -4.2, 0, 'Batch job'),
      n('c1', 'service', -1.2, -2.3, 'Chunk 1'),
      n('c2', 'service', -1.2, 0, 'Chunk 2'),
      n('c3', 'service', -1.2, 2.3, 'Chunk 3'),
      n('db', 'db', 1.8, 0, 'PostgreSQL'),
      n('report', 'external', 4.4, 0, { en: 'Report', vi: 'Báo cáo' }),
    ],
    edges: [['job', 'c1'], ['job', 'c2'], ['job', 'c3'], ['c1', 'db'], ['c2', 'db'], ['c3', 'db'], ['db', 'report']],
  },
  'loan-management': {
    at: [7, 5],
    nodes: [
      n('apply', 'external', -4.2, -1.9, { en: 'Application', vi: 'Hồ sơ vay' }),
      n('review', 'service', -1.4, -1.9, { en: 'Review', vi: 'Thẩm định' }),
      n('approve', 'service', 1.4, -1.9, { en: 'Approval', vi: 'Phê duyệt' }),
      n('queue', 'queue', 4.2, -1.9, 'RabbitMQ'),
      n('pay', 'service', 4.2, 1.9, { en: 'Disbursement', vi: 'Giải ngân' }),
      n('notify', 'service', 1.4, 1.9, { en: 'Notification', vi: 'Thông báo' }),
      n('db', 'db', -1.4, 1.9, 'PostgreSQL'),
    ],
    edges: [['apply', 'review'], ['review', 'approve'], ['approve', 'queue'], ['queue', 'pay'], ['queue', 'notify'], ['review', 'db']],
  },
};

export const labelOf = (node: SystemNode, lang: Lang) => (typeof node.label === 'string' ? node.label : node.label[lang]);

/** Corner points of an edge, running along the axes. */
export function route(system: System, [from, to]: [string, string]): [x: number, z: number][] {
  const find = (id: string) => {
    const node = system.nodes.find((item) => item.id === id);
    if (!node) throw new Error(`Unknown diagram node "${id}"`);
    return node;
  };
  const a = find(from), b = find(to);
  if (a.x === b.x || a.z === b.z) return [[a.x, a.z], [b.x, b.z]];
  const mid = (a.x + b.x) / 2;
  return [[a.x, a.z], [mid, a.z], [mid, b.z], [b.x, b.z]];
}
