"""Pure-Python ISO/IEC 18004 QR Code SVG generator (Versions 1-9, ECC Level L)."""

from __future__ import annotations

import base64

# Version table for ECC Level L (Byte mode):
# version -> (size, data_codewords, ec_codewords_per_block, blocks, alignment_centers)
_VERSION_SPECS: dict[int, tuple[int, int, int, int, tuple[int, ...]]] = {
    1: (21, 19, 7, 1, ()),
    2: (25, 34, 10, 1, (6, 18)),
    3: (29, 55, 15, 1, (6, 22)),
    4: (33, 80, 20, 1, (6, 26)),
    5: (37, 108, 26, 1, (6, 30)),
    6: (41, 136, 18, 2, (6, 34)),
    7: (45, 156, 20, 2, (6, 22, 38)),
    8: (49, 194, 24, 2, (6, 24, 42)),
    9: (53, 232, 30, 2, (6, 26, 46)),
}

# Precomputed GF(256) exp/log tables with primitive polynomial 0x11D
_GF_EXP = [0] * 512
_GF_LOG = [0] * 256
_x = 1
for _i in range(255):
    _GF_EXP[_i] = _x
    _GF_LOG[_x] = _i
    _x <<= 1
    if _x & 0x100:
        _x ^= 0x11D
for _i in range(255, 512):
    _GF_EXP[_i] = _GF_EXP[_i - 255]


def _gf_mul(a: int, b: int) -> int:
    if a == 0 or b == 0:
        return 0
    return _GF_EXP[_GF_LOG[a] + _GF_LOG[b]]


def _rs_generator_poly(degree: int) -> list[int]:
    poly = [1]
    for i in range(degree):
        next_poly = [0] * (len(poly) + 1)
        factor = _GF_EXP[i]
        for j, coeff in enumerate(poly):
            next_poly[j] ^= coeff
            next_poly[j + 1] ^= _gf_mul(coeff, factor)
        poly = next_poly
    return poly


def _rs_remainder(data: list[int], ec_count: int) -> list[int]:
    gen = _rs_generator_poly(ec_count)
    res = list(data) + [0] * ec_count
    for i in range(len(data)):
        coef = res[i]
        if coef != 0:
            for j in range(1, len(gen)):
                res[i + j] ^= _gf_mul(gen[j], coef)
    return res[len(data) :]


def _select_version(byte_len: int) -> int:
    # Byte mode overhead: 4 bits mode + 8 bits length + 4 bits terminator = 2 bytes
    for version, (_, data_cw, _, _, _) in _VERSION_SPECS.items():
        if byte_len + 2 <= data_cw:
            return version
    raise ValueError("QR payload too long for supported versions (max 230 bytes).")


def _encode_data_codewords(payload: bytes, total_data_cw: int) -> list[int]:
    bits: list[int] = []

    def append_bits(value: int, length: int) -> None:
        for shift in range(length - 1, -1, -1):
            bits.append((value >> shift) & 1)

    append_bits(0b0100, 4)  # Byte mode indicator
    append_bits(len(payload), 8)
    for b in payload:
        append_bits(b, 8)

    max_bits = total_data_cw * 8
    terminator = min(4, max_bits - len(bits))
    append_bits(0, terminator)

    while len(bits) % 8 != 0:
        bits.append(0)

    codewords = []
    for i in range(0, len(bits), 8):
        byte = 0
        for bit in bits[i : i + 8]:
            byte = (byte << 1) | bit
        codewords.append(byte)

    pad_bytes = (0xEC, 0x11)
    pad_idx = 0
    while len(codewords) < total_data_cw:
        codewords.append(pad_bytes[pad_idx % 2])
        pad_idx += 1

    return codewords


def _interleave_blocks(
    data_cw: list[int], ec_per_block: int, num_blocks: int
) -> list[int]:
    block_size = len(data_cw) // num_blocks
    data_blocks = [
        data_cw[i * block_size : (i + 1) * block_size] for i in range(num_blocks)
    ]
    ec_blocks = [_rs_remainder(block, ec_per_block) for block in data_blocks]

    result: list[int] = []
    for i in range(block_size):
        for block in data_blocks:
            result.append(block[i])
    for i in range(ec_per_block):
        for block in ec_blocks:
            result.append(block[i])
    return result


def _place_finder(matrix: list[list[int | None]], reserved: list[list[bool]], r: int, c: int) -> None:
    size = len(matrix)
    for dr in range(-1, 8):
        for dc in range(-1, 8):
            nr, nc = r + dr, c + dc
            if 0 <= nr < size and 0 <= nc < size:
                is_border = dr in (-1, 7) or dc in (-1, 7)
                if is_border:
                    val = 0
                elif dr in (0, 6) or dc in (0, 6) or (2 <= dr <= 4 and 2 <= dc <= 4):
                    val = 1
                else:
                    val = 0
                matrix[nr][nc] = val
                reserved[nr][nc] = True


def _place_alignment(matrix: list[list[int | None]], reserved: list[list[bool]], cr: int, cc: int) -> None:
    for dr in range(-2, 3):
        for dc in range(-2, 3):
            nr, nc = cr + dr, cc + dc
            val = 1 if (max(abs(dr), abs(dc)) in (0, 2)) else 0
            matrix[nr][nc] = val
            reserved[nr][nc] = True


def _format_bits_l_mask0() -> int:
    # ECC L = 01, Mask 0 = 000 -> data = 0b01000
    data = 0b01000
    rem = data << 10
    gen = 0b10100110111
    for shift in range(4, -1, -1):
        if rem & (1 << (shift + 10)):
            rem ^= gen << shift
    return ((data << 10) | rem) ^ 0b101010000010010


def _version_info_bits(version: int) -> int:
    # BCH(18, 6) with generator polynomial 0x1F25 (ISO/IEC 18004 §7.10)
    rem = version << 12
    gen = 0x1F25
    for shift in range(5, -1, -1):
        if rem & (1 << (shift + 12)):
            rem ^= gen << shift
    return (version << 12) | rem


def build_qr_matrix(text: str) -> list[list[int]]:
    """Build a 2D QR code module matrix (0=light, 1=dark) for the given text."""
    payload = text.encode("utf-8")
    version = _select_version(len(payload))
    size, data_cw_count, ec_per_block, num_blocks, align_centers = _VERSION_SPECS[version]

    data_cw = _encode_data_codewords(payload, data_cw_count)
    all_cw = _interleave_blocks(data_cw, ec_per_block, num_blocks)

    matrix: list[list[int | None]] = [[None] * size for _ in range(size)]
    reserved: list[list[bool]] = [[False] * size for _ in range(size)]

    # Finder patterns
    _place_finder(matrix, reserved, 0, 0)
    _place_finder(matrix, reserved, 0, size - 7)
    _place_finder(matrix, reserved, size - 7, 0)

    # Alignment patterns
    for r in align_centers:
        for c in align_centers:
            if not reserved[r][c]:
                _place_alignment(matrix, reserved, r, c)

    # Timing patterns
    for i in range(8, size - 8):
        val = 1 if i % 2 == 0 else 0
        if not reserved[6][i]:
            matrix[6][i] = val
            reserved[6][i] = True
        if not reserved[i][6]:
            matrix[i][6] = val
            reserved[i][6] = True

    # Dark module & reserve format info areas
    matrix[size - 8][8] = 1
    reserved[size - 8][8] = True
    for i in range(9):
        reserved[8][i] = True
        reserved[i][8] = True
    for i in range(8):
        reserved[8][size - 1 - i] = True
        reserved[size - 1 - i][8] = True

    # Version information areas (Versions >= 7)
    if version >= 7:
        v_bits = _version_info_bits(version)
        for i in range(18):
            bit = (v_bits >> i) & 1
            r = i // 3
            c = size - 11 + (i % 3)
            # Top-right block
            matrix[r][c] = bit
            reserved[r][c] = True
            # Bottom-left block
            matrix[c][r] = bit
            reserved[c][r] = True

    # Place data bits (zigzag upward/downward) with Mask 0 ((r + c) % 2 == 0)
    bit_stream = [(cw >> shift) & 1 for cw in all_cw for shift in range(7, -1, -1)]
    bit_idx = 0
    col = size - 1
    upward = True
    while col > 0:
        if col == 6:
            col -= 1
        rows = range(size - 1, -1, -1) if upward else range(size)
        for row in rows:
            for c in (col, col - 1):
                if not reserved[row][c]:
                    bit = bit_stream[bit_idx] if bit_idx < len(bit_stream) else 0
                    bit_idx += 1
                    if (row + c) % 2 == 0:
                        bit ^= 1
                    matrix[row][c] = bit
        upward = not upward
        col -= 2

    # Write format info bits (ECC L, Mask 0)
    fmt = _format_bits_l_mask0()
    fmt_bits = [(fmt >> i) & 1 for i in range(15)]

    # Top-left horizontal & vertical
    coords_a = [
        (8, 0), (8, 1), (8, 2), (8, 3), (8, 4), (8, 5), (8, 7), (8, 8),
        (7, 8), (5, 8), (4, 8), (3, 8), (2, 8), (1, 8), (0, 8),
    ]
    for i, (r, c) in enumerate(coords_a):
        matrix[r][c] = fmt_bits[14 - i]

    # Bottom-left vertical & top-right horizontal
    coords_b = [
        (size - 1, 8), (size - 2, 8), (size - 3, 8), (size - 4, 8),
        (size - 5, 8), (size - 6, 8), (size - 7, 8),
        (8, size - 8), (8, size - 7), (8, size - 6), (8, size - 5),
        (8, size - 4), (8, size - 3), (8, size - 2), (8, size - 1),
    ]
    for i, (r, c) in enumerate(coords_b):
        matrix[r][c] = fmt_bits[14 - i]

    return [[cell or 0 for cell in row] for row in matrix]


def generate_qr_svg(
    text: str,
    scale: int = 4,
    border: int = 2,
    dark_color: str = "#111827",
    light_color: str = "#ffffff",
) -> str:
    """Return a clean standalone SVG string encoding the given text as a QR Code."""
    matrix = build_qr_matrix(text)
    size = len(matrix)
    dim = (size + border * 2) * scale
    rects = []
    for r, row in enumerate(matrix):
        for c, val in enumerate(row):
            if val:
                x = (c + border) * scale
                y = (r + border) * scale
                rects.append(f'<rect x="{x}" y="{y}" width="{scale}" height="{scale}"/>')
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {dim} {dim}" '
        f'width="{dim}" height="{dim}" shape-rendering="crispEdges">'
        f'<rect width="100%" height="100%" fill="{light_color}"/>'
        f'<g fill="{dark_color}">{"".join(rects)}</g>'
        f"</svg>"
    )


def generate_qr_svg_data_uri(text: str, scale: int = 4, border: int = 2) -> str:
    """Return an SVG data URI suitable for <img> tags and PDF templates."""
    svg = generate_qr_svg(text, scale=scale, border=border)
    encoded = base64.b64encode(svg.encode("utf-8")).decode("ascii")
    return f"data:image/svg+xml;base64,{encoded}"
