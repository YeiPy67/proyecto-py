"""Revisión estática simple de un .sql: comillas, $$ y paréntesis balanceados por sentencia; lista de sentencias."""
import sys, re
src = open(sys.argv[1], encoding="utf-8").read()
i, n, stmts, cur, depth, line = 0, len(src), [], [], 0, 1
start_line = 1
errs = []
while i < n:
    c = src[i]
    if c == "\n": line += 1
    if src.startswith("--", i):
        j = src.find("\n", i); j = n if j < 0 else j
        i = j; continue
    if c == "'":
        j = i + 1
        while True:
            k = src.find("'", j)
            if k < 0: errs.append(f"comilla sin cerrar en línea {line}"); k = n; break
            if src.startswith("''", k): j = k + 2; continue
            break
        seg = src[i:k + 1]; line += seg.count("\n"); cur.append(seg); i = k + 1; continue
    m = re.match(r"\$([a-zA-Z_]*)\$", src[i:])
    if m:
        tag = m.group(0); k = src.find(tag, i + len(tag))
        if k < 0: errs.append(f"{tag} sin cerrar en línea {line}"); break
        seg = src[i:k + len(tag)]
        # paréntesis dentro del cuerpo (sin contar strings ni comentarios)
        body = re.sub(r"--[^\n]*", "", seg[len(tag):-len(tag)])
        body = re.sub(r"'(?:[^']|'')*'", "''", body)
        if body.count("(") != body.count(")"): errs.append(f"paréntesis desbalanceados en cuerpo $$ desde línea {line}")
        line += seg.count("\n"); cur.append(seg); i = k + len(tag); continue
    if c == "(": depth += 1
    if c == ")": depth -= 1
    if c == ";":
        s = "".join(cur).strip()
        if depth != 0: errs.append(f"paréntesis desbalanceados ({depth}) en sentencia que termina en línea {line}: {s[:60]!r}")
        stmts.append((start_line, s)); cur = []; depth = 0; i += 1; start_line = line; continue
    cur.append(c); i += 1
if "".join(cur).strip(): errs.append("texto después del último ';': " + "".join(cur).strip()[:80])
print("sentencias:", len(stmts))
for ln, s in stmts:
    first = " ".join(s.split()[:4])
    print(f"  {ln:5d}  {first[:70]}")
print("ERRORES:" if errs else "sin errores", *errs, sep="\n  ")
