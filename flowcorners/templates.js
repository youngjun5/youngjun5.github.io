"use strict";
async function templateLibrary() {
  let built = [],
    saved = [],
    options = [],
    currentPlan;
  const getSaved = () => api("/api/templates");
  modal(
    "보드 템플릿",
    '<button type="button" id="visualPlans">보드 구성안 미리보기 ↗</button><div class="template-filters"><input id="findTemplate" placeholder="양식 검색" aria-label="양식 검색"><select id="templateGroup" aria-label="분야"></select></div><label for="template">기획 양식</label><select id="template" size="5"></select><ul id="templateContents"></ul><details><summary>내 템플릿 만들기</summary>' +
      input(
        "templateName",
        "현재 프로젝트 보드의 양식 이름",
        current.name,
        100,
      ) +
      '<button type="button" id="keepTemplate">내 라이브러리에 저장</button><small id="templateSaved"></small></details>',
    "보드에 추가",
    async () => {
      const plan = currentPlan;
      if (!plan) throw Error("양식을 선택해 주세요.");
      if (plan.user) {
        const blob = await api("/api/templates/" + plan.id),
          source = blob.board,
          map = new Map(
            [...source.shots, ...source.cards].map((x) => [
              x.id,
              crypto.randomUUID(),
            ]),
          );
        const positions = new Map(
          boardItems(source, false).map((i) => [i.id, i]),
        );
        const root = boardFolder(current),
          position = nextPlace(),
          rootItems = [...source.cards, ...source.shots].filter(
            (x) => !x.folder,
          ),
          top = Math.min(...rootItems.map((x) => positions.get(x.id).y));
        function clone(row, i) {
          const copy = { ...structuredClone(row), id: map.get(row.id) };
          if (copy.folder) copy.folder = map.get(copy.folder);
          else {
            if (root) copy.folder = root;
            copy.x = positions.get(row.id).x;
            copy.y = positions.get(row.id).y - top + position.y;
          }
          return copy;
        }
        const cards = source.cards.map(clone),
          shots = source.shots.map(clone);
        await persist({
          ...current,
          cards: [...current.cards, ...cards],
          shots: [...current.shots, ...shots],
          edges: [
            ...current.edges,
            ...source.edges.map((e) => e.map((x) => map.get(x))),
          ],
          groups: [
            ...current.groups,
            ...source.groups.map((g) => ({
              ...g,
              id: crypto.randomUUID(),
              members: g.members.map((x) => map.get(x)),
            })),
          ],
        });
        focusCard(cards.find((x) => (x.folder || "") === root) || shots[0]);
        return;
      }
      const cards = plan.items.map(([kind, title, body], i) =>
        material(kind, title, body, nextPlace(i)),
      );
      await persist({
        ...current,
        cards: [...current.cards, ...cards],
        edges: [
          ...current.edges,
          ...cards.slice(1).map((c, i) => [cards[i].id, c.id]),
        ],
      });
      focusCard(cards[0]);
    },
  );
  $("visualPlans").onclick = () => {
    dlg.close();
    shelfView = "plans";
    toggleShelf(true);
    $("shelfBody").querySelector("[data-plan]")?.focus();
  };
  const draw = () => {
    const q = $("findTemplate").value.trim().toLowerCase(),
      cat = $("templateGroup").value;
    options = [...saved, ...built].filter(
      (p) =>
        (!cat || p.category === cat) &&
        (!q ||
          (
            p.name +
            " " +
            p.category +
            " " +
            (p.items || []).map((x) => x[2]).join(" ")
          )
            .toLowerCase()
            .includes(q)),
    );
    const menu = $("template");
    menu.replaceChildren(
      ...options.map((p, i) => new Option(p.name + " · " + p.category, i)),
    );
    menu.selectedIndex = options.length ? 0 : -1;
    preview();
  };
  const preview = () => {
    currentPlan = options[$("template").selectedIndex];
    const ul = $("templateContents");
    ul.replaceChildren();
    if (currentPlan?.user)
      ul.textContent =
        "자료 " +
        currentPlan.cards +
        "개 · 컷 " +
        currentPlan.shots +
        "개 · 하위 보드·연결선·장면 그룹 포함";
    else if (currentPlan)
      for (const [, name, body] of currentPlan.items) {
        const li = document.createElement("li");
        li.textContent = name + " · " + body;
        ul.append(li);
      }
    else ul.textContent = "검색 결과가 없습니다.";
    $("submit").disabled = !currentPlan;
  };
  const updateGroups = () => {
    const cat = $("templateGroup").value;
    $("templateGroup").replaceChildren(
      new Option("모든 분야", ""),
      ...[...new Set([...saved, ...built].map((p) => p.category))].map(
        (x) => new Option(x, x),
      ),
    );
    $("templateGroup").value = cat;
  };
  const normalize = (list) =>
    list.map((p) => ({ ...p, user: true, category: "내 템플릿" }));
  $("template").onchange = preview;
  $("findTemplate").oninput = $("templateGroup").onchange = draw;
  $("keepTemplate").onclick = async () => {
    try {
      const name = $("templateName").value.trim();
      await api("/api/templates", {
        project: current.id,
        revision: current.revision,
        name,
      });
      saved = normalize(await getSaved());
      updateGroups();
      $("templateGroup").value = "내 템플릿";
      $("findTemplate").value = "";
      draw();
      $("templateSaved").textContent = "저장했습니다.";
    } catch (e) {
      $("formError").textContent = e.message;
    }
  };
  try {
    const [data, users] = await Promise.all([api("/api/tactics"), getSaved()]);
    if (!$("findTemplate")) return;
    built = [
      ...templates.map((p) => ({ ...p, category: "기본 기획" })),
      ...data.map(([category, name, question, action, check]) => ({
        category,
        name,
        items: [
          ["document", "기획 질문", question],
          ["note", "제작 과제", action],
          ["tasks", "완료 기준", "[ ] " + check],
        ],
      })),
    ];
    saved = normalize(users);
    updateGroups();
    draw();
  } catch (e) {
    $("formError").textContent = e.message;
  }
}
