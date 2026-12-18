# summary.py runs.csv: per version and step, the median of each measure over its runs (only runs that took the test copy)
import csv, sys, statistics as st
rows = [r for r in csv.DictReader(open(sys.argv[1]))]
use = [r for r in rows if r['took_test_copy'] == 'yes'] or rows
vs = sorted({r['version'] for r in use}, key=lambda v: (not v.isdigit(), int(v) if v.isdigit() else 0, v)); steps = ['details', 'down12', 'right15', 'left15']
def med(v, s, k):
    x = [float(r[k]) for r in use if r['version'] == v and r['step'] == s and r[k] not in ('', None)]
    return st.median(x) if x else float('nan')
print('runs used %d of %d' % (len(use) // 4, len(rows) // 4))
for s in steps:
    print('\n' + s + ': version | frames | janky % | P50 | P90 | P95 | P99 ms | Lampa MB | page MB')
    for v in vs:
        n = sum(1 for r in use if r['version'] == v and r['step'] == s)
        print('  %s.%s (%d) | %3.0f | %4.1f | %3.0f | %3.0f | %3.0f | %3.0f | %3.0f | %3.0f' % (v[0], v[1:], n, *[med(v, s, k) for k in ('frames', 'janky_pct', 'p50', 'p90', 'p95', 'p99', 'lampa_mb', 'page_mb')]))
