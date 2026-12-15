# Removes bits of neighbouring frames that leak into a cell (small pieces touching the cell's edge).
# Usage: python3 tools/art/clean_cells.py [--major] assets/hosts/wsheet_*.webp
#   --major: also drop every small piece anywhere in the cell (scraps left after removing painted hands)
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
CW, CH = 256, 384
major = '--major' in sys.argv
for path in [a for a in sys.argv[1:] if a != '--major']:
    im = np.array(Image.open(path).convert('RGBA'))
    removed = 0
    for r in range(6):
        for c in range(6):
            cell = im[r * CH:(r + 1) * CH, c * CW:(c + 1) * CW]
            solid = cell[:, :, 3] > 40
            lab, n = ndimage.label(solid, structure=np.ones((3, 3)))
            if n < 2: continue
            sizes = ndimage.sum(solid, lab, range(1, n + 1)); big = sizes.max()
            border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
            for k in (range(1, n + 1) if major else border):
                if sizes[k - 1] < (0.2 if major else 0.25) * big:
                    cell[ndimage.binary_dilation(lab == k, iterations=2), 3] = 0; removed += 1
    Image.fromarray(im, 'RGBA').save(path, 'WEBP', quality=88, method=6)
    print(path, 'removed', removed)
