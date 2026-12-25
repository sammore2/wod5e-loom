# Changelog

All notable changes to this project are documented here.
Each release tag `vX.Y.Z` publishes the section headed `## [X.Y.Z]` as its release notes.

## [2.2.0]

### Added
- **Painel de combate:** a iniciativa segue a ordem em que cada um declara a ação. Há ataque, defesa, contra-ataque, rolagem única, confronto social (com modificadores do Narrador) e fuga; a Força de Vontade pode ser usada antes de confirmar, e o dano vai direto para a Vitalidade.
- **Armas:** opção "Dano agravado" na ficha da arma.
- **Loot (Loom 4):** baús, objetos e SPCs caídos podem guardar armas, armaduras, equipamentos e talismãs. Não há moedas. Trancas abrem com a chave, pelo Narrador, com Destreza + Ladroagem ou com Força + Atletismo.
- **Testes em tiles (Loom 4):** um tile pode pedir uma parada de dados do V5 (as mais comuns, metade automática ou qualquer habilidade com o atributo à escolha); a dificuldade é o número de sucessos.
- **Menu de rolagens:** o botão voltou, ao lado do botão de dados do chat.

### Fixed
- **Dano de tiles:** armadilhas agora marcam as caixas de Vitalidade ou Força de Vontade; antes o dano sumia. Vampiros sofrem metade do dano superficial.
- **Críticos:** pares de 10 eram contados duas vezes no total usado para comparar com a dificuldade (o card mostrava o valor certo).

## [2.1.4]

### Changed
- **Vitalidade e Força de Vontade nos quadros:** o sistema declara as duas trilhas como trilhas de dano (dano superficial vale metade, agravado vale inteiro, sobre o número de caixas). Os quadros de unidade do Loom mostram a vida e a força de vontade restantes a partir delas, em vez de um valor guardado que podia ficar desatualizado.

## [2.1.3]

### Fixed
- **Ficha de personagem — barra de rolagem:** a área rolável da ficha agora mostra uma barra de rolagem fina no tema da ficha (cor de cada linhagem); antes ela ficava escondida e só dava para rolar com a roda do mouse.

## [2.1.2]

### Fixed
- **Pontos de itens (antecedentes, méritos, defeitos):** clicar nas bolinhas agora salva no próprio item; antes o valor ia para a ficha do ator e sumia ao reabrir (fichas de personagem e de grupo).
- **Ficha de Grupo — itens do compêndio:** arrastar um antecedente do compêndio para a ficha de grupo agora cria o item; antes o drop era tratado como reordenação e nada acontecia.
- **Ficha de Grupo — textos:** Princípios da Crônica e História agora são salvos ao editar.
- **Tema escuro ao abrir fichas:** o tema escuro é aplicado assim que o sistema carrega; antes a ficha de grupo (e qualquer ficha aberta antes de uma de personagem) aparecia com caixas brancas até abrir uma ficha de personagem.
- **Botão de zerar bolinhas:** a primeira bolinha agora mostra um "×", deixando claro que ela zera o contador.

### Changed
- **Traduções:** chaves que faltavam nos idiomas de, es, fr, it, ja, pl, ru e uk foram completadas a partir do modelo.

## [2.1.1]

### Fixed
- **Checkboxes nas Configurações da ficha:** "Mostrar Disciplinas", "Mostrar Dificuldade Geral", "Mostrar Trunfos", "Mostrar Dons" e "Usar campos de entrada" agora usam ação nativa `toggleSetting`, salvando e re-renderizando a ficha imediatamente.
- **Ficha SPC:** alinhamento de Dificuldade Geral (`Mais Forte` / `Normal`), painéis escuros esculpidos, lupa alinhada nos poderes, tradução `WOD5E.WTA.Form` ("Forma"), nome dos Dons via `derivedData.gifts`, ícone da forma de Lobisomem e bolinhas de Fúria em linha única.
- **Wereform Editor:** corrigido crash `Cannot read properties of undefined (reading 'token')`, título `[OBJECT OBJECT]` (colisão de `options.form` com `DEFAULT_OPTIONS.form`), imagem quebrada, abas coladas e seletor de imagem do token migrado para o `FilePickerWindow` nativo do Loom.
- **Navegador de Compêndio:** corrigido filtro de Disciplinas (e demais tipos com subtipos) que zerava resultados quando entradas leves do compêndio não traziam `.system`.
- **Fichas de Grupo (Coterie, Alcateia e Célula):** corrigido crash `Cannot read properties of undefined (reading 'split')` ao adicionar Lobisomem em Alcateia, tema escuro e contraste nos cards de membro, tamanho da Forma Ativa (`34×34px`), caixas de Vitalidade/Força de Vontade sem invasão entre colunas e cabeçalho 2×2 uniforme (corrigindo o antigo typo `.portilion`).
- **Cabeçalho geral:** ajuste automático de fonte (`auto-fit`) para nomes no retrato (grandes em nomes curtos e 1 linha sem corte em nomes longos) e botão `Resistir ao Frenesi` travado em linha única.

## [2.1.0]

### Changed
- Redesign completo das fichas de ator (Vampiro, Ghoul, Lobisomem, Caçador, Mortal, SPC e Grupo) e fichas de item com estética gótica escura, preservando temas customizáveis por splat, banners do cabeçalho e fonte `Modesto Condensed` no modo travado.
- Molduras ornamentadas individuais por splat (Vampiro, Lobisomem, Caçador e Mortal) aplicadas ao retrato das fichas de ator.
- Dock lateral de abas fundido à janela sem emenda, caixas de dano chanfradas (17px), pips 3D, painéis esculpidos e exibição do ícone real do item nos slots dinâmicos (Clã, Tribo, Augúrio, Credo, Predador, Ressonância).
- Fichas de item padronizadas em tema escuro (`580×540`), com abas proporcionais em linha única e melhor espaçamento interno.

### Fixed
- Banner inferior da ficha de ator não sobrepõe mais o final das Habilidades nem a aba de Experiência; coluna `Quantidade` de Experiência não quebra mais palavra.
- Nome do personagem no retrato travado permanece sempre em uma única linha sem vazar sobre a seção de Atributos.
- Criação de itens (incluindo `power` pela barra lateral ou pela ficha) agora aplica e exibe o ícone padrão do tipo em `imgUrl`.
- Corrigido ciclo infinito da variável `--werewolf-color-3` em `mortal-styling.less`.

## [2.0.5]

### Fixed
- Modificadores de itens criados ou editados (inclusive os de uma habilidade específica, como Performance) já valem na próxima rolagem, sem precisar recarregar a página.

## [2.0.4]

### Fixed
- Modificadores de itens (qualidades, defeitos, antecedentes e outros) voltam a entrar nas pools de dados. Antes eram ignorados porque os itens do ator não eram encontrados ao juntar os bônus.

## [2.0.3]

### Fixed
- Atributos que a ficha não tem salvos (fichas criadas antes do atributo existir) contam 1 na rolagem, como a ficha mostra, em vez de 0. Habilidades não mudam.

## [2.0.2]

### Added
- Cards de tooltip para itens nas fichas, nos compêndios e na barra lateral, com cores correspondentes ao tipo de ator ou item quando identificado.
- Descrições longas nos cards podem ser percorridas com a roda do mouse sobre o item.

### Fixed
- Poderes arrastados do compêndio mantêm sua disciplina e a tornam visível na ficha.
- Cards longos se ajustam ao espaço disponível na tela; imagens das descrições são reduzidas e centralizadas nos cards e nas fichas de item.

## [2.0.1]
###Added
**Filepicker in Settings**: Filepicker added to the header and background fields in the system settings.

## [2.0.0]

###Fixed
**Placeholders**: Fix Settings Placeholders Inputs.

###Changed
**Redesign Sheet**: Redesign of the character sheet in the tabs and window style.

## [1.0.11]

### Added
- **External Floating Tab Dock on Left Edge**: Character sheet navigation tabs now float outside the window on the left edge, freeing 100% of the internal usable width for sheet data and removing the previous rigid offset.
- **Image Pickers in Actor Settings**: Replaced the old image tag with text inputs and dedicated browse buttons integrated into LoomVTT's native `FilePickerWindow`, allowing users to easily customize actor header and background images.

### Changed
- **Seamless Window Header Integration**: The `.loom-window-header` is now positioned with a translucent gradient overlay on top of the sheet header artwork, unifying the top of the window as a single visual block while providing padding protection for window controls.

### Fixed
- **Disciplines, Ceremonies, and Rituals Tree**: Vertical connection lines are now continuous without gaps, horizontal branches extend flush to power icons, and tree roots connect cleanly under category icons without piercing through them.
- **Conditions and Custom Rolls Layout**: Responsive side-by-side flex layout on wider sheets, plus safety padding (`padding-bottom: 50px`) on tabs to prevent content from being clipped by the bottom actor type banner (`.sheet-banner`).
- **Clean Active Tab Styling**: Removed artificial side-bar accent indicators on active tabs, maintaining a clean, native Loom interface aesthetic.

## [1.0.10]

### Changed
- **Dados 3D nativos**: o sistema agora descreve seus dados (cor e símbolo de cada face) ao motor via `Loom.dice3d` e informa quais dados da rolagem são de fome, fúria ou desespero. Uma configuração de cliente escolhe símbolos simples ou coloridos. Os presets e hooks do antigo módulo de dados foram removidos.

## [1.0.9]

### Fixed
- **Latência Zero na Seleção de Poderes**: Eliminada a cadeia de 5 requisições REST sequenciais e reloads que causavam atraso/delay ao selecionar disciplinas e poderes (VTM), dons e poderes de dons (WTA), e vantagens e talentos (HTR). A interface agora atualiza a árvore e os detalhes instantaneamente (0ms) via estado otimista em memória com renderização síncrona, e persiste a seleção em segundo plano por fila serializada em um único update no ator.

## [1.0.8]

### Fixed
- **Humanidade**: Clique esquerdo avança o ciclo (vazio → mancha → caixa preenchida) e clique direito cura manchas ou insere caixa preenchida diretamente, sem travas indevidas de edição da ficha.
- **Contadores de Vitalidade e Força de Vontade**: Suporte aprimorado a clique esquerdo (marca/avança dano) e clique direito (cura dano direto) com atualização visual instantânea e debounce resiliente para persistência.
- **Seleção de Disciplinas e Poderes**: Validação resiliente de disciplinas na árvore e sincronização imediata do painel de detalhes no ator.
- **Modificadores Situacionais**: Removida a aparição de Potência de Sangue como modificador de dados; mantido exclusivamente o Surto de Sangue (aplicável a atributos), especializações de perícias e vantagens/desvantagens de itens.
- **Layout do Cabeçalho e LESS**: O cabeçalho do personagem (`actor-header`) agora preenche 100% da largura até o canto superior esquerdo da janela, eliminando a faixa preta e mantendo a integridade e espaçamento das abas verticais; fontes LESS sincronizadas e CSS compilado via Gulp.

## [1.0.7]

### Fixed
- Especializações de perícias em modificadores de rolagem, ocultação de potência de sangue zerada e correção da seleção de dados para rerrolagem de Força de Vontade.

### Changed
- Dice are registered through the engine's Loom.dice.registerTerm when available; falls back to CONFIG.Dice.terms on older engines.

## [1.0.5]

### Fixed
- Apply pool-category modifiers to standalone skill rolls and only once when categories are combined.

## [1.0.4]

### Fixed
- Prevent Quality and Defect item modifiers from being counted twice in rolls.

## [1.0.3]

### Fixed
- Keep long item descriptions inside a scrollable editor and make item titles readable.
- Align sheet item icons and headings, and give editable notes fields more writing space.
- Improve group sheet title sizing and experience table readability without clipping its columns.
- Make item drag-and-drop into sheets more reliable and route dropped items to the right section.

## [0.1.2]

### Changed
- Keep the distributed stylesheet reproducible from the organized LESS modules and retain the pre-sync CSS backup outside version control.

## [0.1.1]

### Fixed
- Limit non-owner actor sheets to biography and public notes, with private notes stored per user.
- Show the failure margin in Portuguese and Italian roll cards and restore success/failure colors across chat card layouts.
- Run world data migrations once per migration step and wait for document/settings writes to finish.
- Preserve the tested stylesheet while restoring per-system and per-component LESS sources.

## [0.1.0]

Native ruleset for **LoomVTT** supporting Vampire: The Masquerade 5th Edition, Werewolf: The Apocalypse 5th Edition, and Hunter: The Reckoning 5th Edition.

### Highlights
- **Native LoomVTT Architecture:** Built to run directly on LoomVTT without external runtime dependencies.
- **Full Splat Support:** Dedicated character sheets and mechanical systems for Vampires, Ghouls, Werewolves, Hunters, Mortals, and SPCs.
- **Automated Dice Mechanics:** Hunger dice, Rage checks, Desperation, Remorse rolls, Rouse checks, Frenzy rolls, and Willpower re-rolls.
- **Embedded Items & Disciplines:** Full support for Disciplines, Edges, Perks, Talismans, Gifts, Clans, Tribes, and Creeds.
- **Integrated Compendiums:** Pre-compiled SQLite databases for Conditions and Macros ready for instant loading.
- **Multi-language Support:** English, Portuguese (Brasil), Spanish, French, German, and Italian.
