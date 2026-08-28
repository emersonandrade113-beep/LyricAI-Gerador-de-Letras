import { useState, useRef, useEffect } from "react";

const GENEROS = ["Pop", "Rock", "Rap / Hip-Hop", "Sertanejo", "Pagode", "Eletrônica", "Balada", "MPB", "Funk", "Metal"];
const TEMAS = ["Amor", "Superação", "Saudade", "Natureza", "Liberdade", "Distopia", "Amizade", "Traição", "Festa", "Espiritualidade"];
const HUMORES = ["Alegre", "Melancólico", "Motivacional", "Sarcástico", "Romântico", "Angustiado", "Épico", "Nostálgico"];
const ESTRUTURAS = [
  { id: "completa", label: "Letra Completa" },
  { id: "verso", label: "Só um Verso" },
  { id: "refrao", label: "Só o Refrão" },
  { id: "ponte", label: "Ponte / Bridge" },
];

const ITERACAO_OPCOES = [
  { id: "mais_poetico", label: "✦ Mais poético" },
  { id: "mais_rimado", label: "♪ Mais rimado" },
  { id: "mais_intenso", label: "⚡ Mais intenso" },
  { id: "novo_refrao", label: "↺ Novo refrão" },
  { id: "adicionar_ponte", label: "+ Adicionar ponte" },
  { id: "reescrever_tudo", label: "↺ Reescrever tudo" },
];

function buildPrompt({ genero, tema, humor, palavrasChave, estrutura }) {
  const estMap = {
    completa: "uma letra completa com introdução, verso 1, pré-refrão (se aplicável), refrão, verso 2, ponte e refrão final",
    verso: "apenas um verso de música (4 a 8 linhas)",
    refrao: "apenas um refrão marcante e memorável (4 a 6 linhas)",
    ponte: "apenas uma ponte/bridge emocional e contrastante (4 a 6 linhas)",
  };
  const kw = palavrasChave ? `Inclua obrigatoriamente as seguintes palavras ou frases: "${palavrasChave}".` : "";
  return `Você é um letrista profissional brasileiro com vasta experiência em ${genero}.

Crie ${estMap[estrutura] || estMap.completa} de ${genero} com as seguintes características:
- Tema central: ${tema}
- Humor/tom emocional: ${humor}
- Idioma: Português brasileiro, natural e fluido
${kw}

Regras de formatação da resposta:
1. Separe cada seção com seu nome entre colchetes, como: [Verso 1], [Pré-Refrão], [Refrão], [Verso 2], [Ponte], [Refrão Final]
2. Cada seção deve ter entre 4 e 8 linhas
3. Mantenha coerência temática e emocional do início ao fim
4. Priorize rimas naturais (não forçadas) e imagens poéticas
5. O refrão deve ser cativante, repetível e memorável
6. NÃO inclua explicações, comentários ou notas — apenas a letra

Comece diretamente com a primeira seção.`;
}

function buildIterPrompt(letraAtual, opcao) {
  const ops = {
    mais_poetico: "Reescreva esta letra tornando-a mais poética: use mais metáforas, imagens sensoriais e linguagem figurativa. Mantenha a mesma estrutura de seções.",
    mais_rimado: "Reescreva esta letra melhorando as rimas — torne-as mais consistentes e fluidas, sem soar forçado. Mantenha a mesma estrutura de seções.",
    mais_intenso: "Reescreva esta letra com maior intensidade emocional e energia. As palavras devem impactar mais. Mantenha a mesma estrutura de seções.",
    novo_refrao: "Mantenha todos os versos e a ponte desta letra. Reescreva APENAS o refrão (e o refrão final, se houver) com uma nova melodia e novas rimas, mas mantendo o tema.",
    adicionar_ponte: "Esta letra não possui ponte ou a ponte pode ser melhorada. Adicione uma ponte/bridge emocional e contrastante que crie tensão antes do refrão final. Insira-a no lugar correto na letra.",
    reescrever_tudo: "Reescreva completamente esta letra mantendo o mesmo tema, gênero e humor, mas com palavras, imagens e rimas totalmente novas. Mesma estrutura de seções.",
  };
  return `Você é um letrista profissional brasileiro.

Aqui está a letra atual:
---
${letraAtual}
---

Instrução: ${ops[opcao] || ops.reescrever_tudo}

Regras de formatação:
- Mantenha as seções com seus nomes entre colchetes: [Verso 1], [Refrão], [Ponte] etc.
- NÃO inclua explicações, comentários ou notas — apenas a letra modificada
- Cada seção deve ter entre 4 e 8 linhas`;
}

function parseLyrics(text) {
  if (!text) return [];
  const lines = text.split("\n");
  const sections = [];
  let current = null;
  for (const line of lines) {
    const match = line.match(/^\[(.+?)\]/);
    if (match) {
      if (current) sections.push(current);
      current = { title: match[1], lines: [] };
    } else if (current && line.trim()) {
      current.lines.push(line.trim());
    } else if (!current && line.trim()) {
      current = { title: "Letra", lines: [line.trim()] };
    }
  }
  if (current) sections.push(current);
  return sections;
}

const SECTION_COLORS = {
  default: { bg: "#1a1a2e", border: "#7c3aed", text: "#c4b5fd" },
  refrao: { bg: "#1e0a3c", border: "#a855f7", text: "#e9d5ff" },
  ponte: { bg: "#0a1e2e", border: "#06b6d4", text: "#a5f3fc" },
};

function getSectionStyle(title) {
  const t = title.toLowerCase();
  if (t.includes("refrão") || t.includes("refrao")) return SECTION_COLORS.refrao;
  if (t.includes("ponte") || t.includes("bridge")) return SECTION_COLORS.ponte;
  return SECTION_COLORS.default;
}

const SECTION_ICONS = {
  "verso": "♪",
  "refrão": "★",
  "refrao": "★",
  "ponte": "◆",
  "bridge": "◆",
  "pré": "◇",
  "intro": "○",
  "outro": "○",
  "default": "•",
};

function getSectionIcon(title) {
  const t = title.toLowerCase();
  for (const [key, icon] of Object.entries(SECTION_ICONS)) {
    if (key !== "default" && t.includes(key)) return icon;
  }
  return SECTION_ICONS.default;
}

export default function App() {
  const [genero, setGenero] = useState("Pop");
  const [tema, setTema] = useState("Amor");
  const [humor, setHumor] = useState("Melancólico");
  const [estrutura, setEstrutura] = useState("completa");
  const [palavrasChave, setPalavrasChave] = useState("");
  const [loading, setLoading] = useState(false);
  const [lyrics, setLyrics] = useState(null);
  const [rawLyrics, setRawLyrics] = useState("");
  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState("gerar");
  const lyricsRef = useRef(null);

  const callClaude = async (prompt) => {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error.message);
    return data.content.map(b => b.text || "").join("\n").trim();
  };

  const handleGenerate = async () => {
    setLoading(true);
    setError("");
    setLyrics(null);
    try {
      const prompt = buildPrompt({ genero, tema, humor, palavrasChave, estrutura });
      const text = await callClaude(prompt);
      setRawLyrics(text);
      setLyrics(parseLyrics(text));
      setHistory(h => [{ type: "gerada", params: { genero, tema, humor }, text }, ...h.slice(0, 4)]);
      setActiveTab("resultado");
      setTimeout(() => lyricsRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    } catch (e) {
      setError(e.message || "Erro ao gerar letra. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const handleIterate = async (opcao) => {
    if (!rawLyrics) return;
    setLoading(true);
    setError("");
    try {
      const prompt = buildIterPrompt(rawLyrics, opcao);
      const text = await callClaude(prompt);
      setRawLyrics(text);
      setLyrics(parseLyrics(text));
      setHistory(h => [{ type: opcao, params: { genero, tema, humor }, text }, ...h.slice(0, 4)]);
    } catch (e) {
      setError(e.message || "Erro ao refinar letra.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(rawLyrics);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleHistoryLoad = (item) => {
    setRawLyrics(item.text);
    setLyrics(parseLyrics(item.text));
    setActiveTab("resultado");
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #0a0a1a 0%, #0d0d2b 50%, #0a0a1a 100%)",
      fontFamily: "'Georgia', serif",
      color: "#e2e8f0",
      position: "relative",
      overflow: "hidden",
    }}>
      {/* Background decoration */}
      <div style={{
        position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0,
        background: `radial-gradient(ellipse 60% 40% at 20% 20%, rgba(124,58,237,0.12) 0%, transparent 60%),
                     radial-gradient(ellipse 50% 50% at 80% 80%, rgba(6,182,212,0.08) 0%, transparent 60%)`,
      }} />

      {/* Header */}
      <header style={{
        position: "relative", zIndex: 10,
        borderBottom: "1px solid rgba(124,58,237,0.3)",
        background: "rgba(10,10,26,0.8)",
        backdropFilter: "blur(12px)",
        padding: "1.5rem 2rem",
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <div style={{
            width: 44, height: 44,
            background: "linear-gradient(135deg, #7c3aed, #06b6d4)",
            borderRadius: "12px",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 22,
          }}>♫</div>
          <div>
            <h1 style={{ margin: 0, fontSize: "1.5rem", fontWeight: 700, letterSpacing: "0.02em",
              background: "linear-gradient(90deg, #c4b5fd, #67e8f9)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              LyricAI
            </h1>
            <p style={{ margin: 0, fontSize: "0.75rem", color: "#6b7280", letterSpacing: "0.1em", textTransform: "uppercase" }}>
              Compositor com Inteligência Artificial
            </p>
          </div>
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          {["gerar", "resultado", "histórico"].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} style={{
              padding: "0.4rem 1rem", borderRadius: "8px", border: "1px solid",
              borderColor: activeTab === tab ? "#7c3aed" : "rgba(124,58,237,0.2)",
              background: activeTab === tab ? "rgba(124,58,237,0.2)" : "transparent",
              color: activeTab === tab ? "#c4b5fd" : "#6b7280",
              cursor: "pointer", fontSize: "0.85rem", transition: "all 0.2s",
              textTransform: "capitalize",
            }}>{tab}</button>
          ))}
        </div>
      </header>

      <main style={{ position: "relative", zIndex: 10, maxWidth: 900, margin: "0 auto", padding: "2rem 1.5rem" }}>

        {/* TAB: GERAR */}
        {activeTab === "gerar" && (
          <div style={{ animation: "fadeIn 0.3s ease" }}>
            <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
              <h2 style={{ fontSize: "2rem", fontWeight: 700, margin: "0 0 0.5rem",
                background: "linear-gradient(90deg, #e9d5ff, #a5f3fc)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                Crie sua letra
              </h2>
              <p style={{ color: "#9ca3af", fontSize: "1rem", margin: 0 }}>
                Configure os parâmetros e deixe a IA compor com você.
              </p>
            </div>

            {/* Gênero */}
            <Section label="🎵 Gênero Musical">
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                {GENEROS.map(g => (
                  <ChipBtn key={g} active={genero === g} onClick={() => setGenero(g)}>{g}</ChipBtn>
                ))}
              </div>
            </Section>

            {/* Tema */}
            <Section label="💡 Tema">
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                {TEMAS.map(t => (
                  <ChipBtn key={t} active={tema === t} onClick={() => setTema(t)}>{t}</ChipBtn>
                ))}
              </div>
            </Section>

            {/* Humor */}
            <Section label="🎭 Humor / Tom Emocional">
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                {HUMORES.map(h => (
                  <ChipBtn key={h} active={humor === h} onClick={() => setHumor(h)}>{h}</ChipBtn>
                ))}
              </div>
            </Section>

            {/* Estrutura */}
            <Section label="📝 O que gerar">
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                {ESTRUTURAS.map(e => (
                  <ChipBtn key={e.id} active={estrutura === e.id} onClick={() => setEstrutura(e.id)}>{e.label}</ChipBtn>
                ))}
              </div>
            </Section>

            {/* Palavras-chave */}
            <Section label="🔑 Palavras-chave (opcional)">
              <textarea
                value={palavrasChave}
                onChange={e => setPalavrasChave(e.target.value)}
                placeholder="Ex: lua, distância, recomeço, vento sul..."
                rows={2}
                style={{
                  width: "100%", background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(124,58,237,0.3)", borderRadius: "10px",
                  color: "#e2e8f0", padding: "0.75rem 1rem", fontSize: "0.95rem",
                  resize: "vertical", fontFamily: "inherit", outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </Section>

            {/* Preview do Prompt */}
            <details style={{ marginBottom: "1.5rem" }}>
              <summary style={{ cursor: "pointer", color: "#6b7280", fontSize: "0.8rem", letterSpacing: "0.05em", userSelect: "none" }}>
                VER PROMPT DE ENGENHARIA ↓
              </summary>
              <pre style={{
                marginTop: "0.75rem", padding: "1rem", background: "rgba(0,0,0,0.4)",
                borderRadius: "8px", border: "1px solid rgba(124,58,237,0.15)",
                fontSize: "0.75rem", color: "#9ca3af", overflowX: "auto", whiteSpace: "pre-wrap",
              }}>
                {buildPrompt({ genero, tema, humor, palavrasChave, estrutura })}
              </pre>
            </details>

            {error && (
              <div style={{ padding: "0.75rem 1rem", background: "rgba(220,38,38,0.1)", border: "1px solid rgba(220,38,38,0.3)", borderRadius: "8px", color: "#fca5a5", marginBottom: "1rem", fontSize: "0.9rem" }}>
                ⚠ {error}
              </div>
            )}

            <button onClick={handleGenerate} disabled={loading} style={{
              width: "100%", padding: "1rem", borderRadius: "12px",
              background: loading ? "rgba(124,58,237,0.3)" : "linear-gradient(135deg, #7c3aed, #06b6d4)",
              border: "none", color: "#fff", fontSize: "1.1rem", fontWeight: 600,
              cursor: loading ? "not-allowed" : "pointer", letterSpacing: "0.05em",
              transition: "all 0.3s", opacity: loading ? 0.7 : 1,
            }}>
              {loading ? "✦ Compondo..." : "✦ Gerar Letra"}
            </button>
          </div>
        )}

        {/* TAB: RESULTADO */}
        {activeTab === "resultado" && (
          <div style={{ animation: "fadeIn 0.3s ease" }} ref={lyricsRef}>
            {!lyrics && !loading && (
              <div style={{ textAlign: "center", padding: "4rem 0", color: "#4b5563" }}>
                <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>♪</div>
                <p>Nenhuma letra gerada ainda.<br/>Vá para a aba <strong style={{ color: "#7c3aed" }}>Gerar</strong> e crie sua música!</p>
              </div>
            )}

            {loading && (
              <div style={{ textAlign: "center", padding: "4rem 0" }}>
                <div style={{ fontSize: "3rem", marginBottom: "1rem", animation: "spin 2s linear infinite", display: "inline-block" }}>♫</div>
                <p style={{ color: "#9ca3af" }}>A IA está compondo sua letra...</p>
              </div>
            )}

            {lyrics && !loading && (
              <>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: "1.4rem", color: "#c4b5fd" }}>Sua letra</h2>
                    <p style={{ margin: 0, fontSize: "0.8rem", color: "#6b7280" }}>
                      {genero} · {tema} · {humor}
                    </p>
                  </div>
                  <button onClick={handleCopy} style={{
                    padding: "0.5rem 1rem", borderRadius: "8px",
                    border: "1px solid rgba(124,58,237,0.4)",
                    background: copied ? "rgba(16,185,129,0.15)" : "rgba(124,58,237,0.1)",
                    color: copied ? "#6ee7b7" : "#c4b5fd",
                    cursor: "pointer", fontSize: "0.85rem", transition: "all 0.2s",
                  }}>
                    {copied ? "✓ Copiado!" : "⎘ Copiar"}
                  </button>
                </div>

                <div style={{ display: "grid", gap: "1rem", marginBottom: "2rem" }}>
                  {lyrics.map((sec, i) => {
                    const style = getSectionStyle(sec.title);
                    const icon = getSectionIcon(sec.title);
                    return (
                      <div key={i} style={{
                        background: style.bg,
                        border: `1px solid ${style.border}`,
                        borderRadius: "12px", padding: "1.25rem 1.5rem",
                        transition: "transform 0.2s",
                      }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
                          <span style={{ color: style.border, fontSize: "1rem" }}>{icon}</span>
                          <span style={{ color: style.border, fontSize: "0.8rem", letterSpacing: "0.12em", textTransform: "uppercase", fontFamily: "'Georgia', serif" }}>
                            {sec.title}
                          </span>
                        </div>
                        <div style={{ lineHeight: 1.9 }}>
                          {sec.lines.map((line, j) => (
                            <p key={j} style={{ margin: "0.1rem 0", color: "#e2e8f0", fontSize: "1rem", fontStyle: "italic" }}>
                              {line}
                            </p>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Iteração */}
                <div style={{
                  background: "rgba(255,255,255,0.02)", border: "1px solid rgba(124,58,237,0.2)",
                  borderRadius: "12px", padding: "1.25rem 1.5rem", marginBottom: "1rem",
                }}>
                  <p style={{ margin: "0 0 1rem", color: "#9ca3af", fontSize: "0.85rem", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                    ↺ Refinar a letra
                  </p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                    {ITERACAO_OPCOES.map(op => (
                      <button key={op.id} onClick={() => handleIterate(op.id)} disabled={loading} style={{
                        padding: "0.5rem 0.9rem", borderRadius: "8px",
                        border: "1px solid rgba(124,58,237,0.3)",
                        background: "rgba(124,58,237,0.08)",
                        color: "#c4b5fd", cursor: loading ? "not-allowed" : "pointer",
                        fontSize: "0.85rem", transition: "all 0.2s",
                      }}>
                        {op.label}
                      </button>
                    ))}
                  </div>
                </div>

                {error && (
                  <div style={{ padding: "0.75rem 1rem", background: "rgba(220,38,38,0.1)", border: "1px solid rgba(220,38,38,0.3)", borderRadius: "8px", color: "#fca5a5", fontSize: "0.9rem" }}>
                    ⚠ {error}
                  </div>
                )}

                <button onClick={() => setActiveTab("gerar")} style={{
                  marginTop: "0.5rem", width: "100%", padding: "0.75rem",
                  borderRadius: "10px", border: "1px solid rgba(124,58,237,0.3)",
                  background: "transparent", color: "#7c3aed", cursor: "pointer",
                  fontSize: "0.95rem", transition: "all 0.2s",
                }}>
                  ← Voltar e gerar nova letra
                </button>
              </>
            )}
          </div>
        )}

        {/* TAB: HISTÓRICO */}
        {activeTab === "histórico" && (
          <div style={{ animation: "fadeIn 0.3s ease" }}>
            <h2 style={{ fontSize: "1.4rem", color: "#c4b5fd", marginBottom: "1.5rem" }}>Histórico de letras</h2>
            {history.length === 0 ? (
              <div style={{ textAlign: "center", padding: "3rem 0", color: "#4b5563" }}>
                <p>Nenhuma letra gerada nesta sessão ainda.</p>
              </div>
            ) : (
              <div style={{ display: "grid", gap: "1rem" }}>
                {history.map((item, i) => (
                  <div key={i} style={{
                    background: "rgba(124,58,237,0.05)", border: "1px solid rgba(124,58,237,0.2)",
                    borderRadius: "12px", padding: "1rem 1.25rem",
                    display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "1rem",
                  }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.5rem" }}>
                        <Tag>{item.params.genero}</Tag>
                        <Tag>{item.params.tema}</Tag>
                        <Tag color="#06b6d4">{item.params.humor}</Tag>
                        {item.type !== "gerada" && <Tag color="#f59e0b">{item.type.replace("_", " ")}</Tag>}
                      </div>
                      <p style={{ margin: 0, fontSize: "0.85rem", color: "#6b7280", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {item.text.substring(0, 80)}...
                      </p>
                    </div>
                    <button onClick={() => handleHistoryLoad(item)} style={{
                      flexShrink: 0, padding: "0.4rem 0.8rem", borderRadius: "8px",
                      border: "1px solid rgba(124,58,237,0.4)", background: "rgba(124,58,237,0.1)",
                      color: "#c4b5fd", cursor: "pointer", fontSize: "0.8rem",
                    }}>
                      Ver
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        * { box-sizing: border-box; }
        textarea:focus { border-color: rgba(124,58,237,0.6) !important; box-shadow: 0 0 0 3px rgba(124,58,237,0.12); }
      `}</style>
    </div>
  );
}

function Section({ label, children }) {
  return (
    <div style={{ marginBottom: "1.5rem" }}>
      <label style={{ display: "block", fontSize: "0.85rem", letterSpacing: "0.08em", color: "#9ca3af", marginBottom: "0.6rem", textTransform: "uppercase" }}>
        {label}
      </label>
      {children}
    </div>
  );
}

function ChipBtn({ active, onClick, children }) {
  return (
    <button onClick={onClick} style={{
      padding: "0.4rem 0.9rem", borderRadius: "20px",
      border: `1px solid ${active ? "#7c3aed" : "rgba(124,58,237,0.2)"}`,
      background: active ? "rgba(124,58,237,0.25)" : "rgba(255,255,255,0.03)",
      color: active ? "#c4b5fd" : "#6b7280",
      cursor: "pointer", fontSize: "0.875rem", transition: "all 0.15s", fontFamily: "inherit",
    }}>{children}</button>
  );
}

function Tag({ children, color = "#7c3aed" }) {
  return (
    <span style={{
      padding: "0.2rem 0.6rem", borderRadius: "20px", fontSize: "0.75rem",
      background: `${color}20`, border: `1px solid ${color}40`, color,
    }}>{children}</span>
  );
}
