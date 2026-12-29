<div align="center">

<img src="./assets/banner.svg" width="100%" alt="uk_god — Limjong-uk의 게임, Python 도구, 3D 바람 모델링 연구실">

# uk_god

**브라우저에서 즐기는 게임 · 반복 작업을 줄이는 Python · 바람의 흐름을 그리는 CFD**

[![Play](https://img.shields.io/badge/PLAY-전설의_대장간-ef7142?style=for-the-badge&logo=googlechrome&logoColor=white)](https://limjong-uk.github.io/uk_god/uk_hot/)
[![Python](https://img.shields.io/badge/PYTHON-UK__COLD-3677bd?style=for-the-badge&logo=python&logoColor=white)](./uk_cold/)
[![Wind](https://img.shields.io/badge/CFD_LAB-UK__AIR-108579?style=for-the-badge)](./uk_air/)

![Last commit](https://img.shields.io/github/last-commit/Limjong-uk/uk_god?style=flat-square)
![Stars](https://img.shields.io/github/stars/Limjong-uk/uk_god?style=flat-square&color=f5b642)
[![Issues](https://img.shields.io/github/issues/Limjong-uk/uk_god?style=flat-square)](https://github.com/Limjong-uk/uk_god/issues)

[게임 시작](https://limjong-uk.github.io/uk_god/uk_hot/)　·　[무기 도감](https://limjong-uk.github.io/uk_god/uk_hot/armory.html)　·　[로컬 실행](#quick-start)　·　[개발 계획](#roadmap)

</div>

## Projects

| 프로젝트 | 무엇을 만들고 있나요? | 공개 상태 |
| :--- | :--- | :--- |
| 🔥 [**uk_hot**](./uk_hot/) | 강화할지, 팔지, 토벌에 나설지 선택하는 웹 RPG | 🟢 플레이 가능 |
| ❄️ [**uk_cold**](./uk_cold/) | 파일 정리와 데이터 검증을 돕는 Python 도구 | ⚪ 기획 중 |
| 🌬️ [**uk_air**](./uk_air/) | Boeing 737 단면의 압력과 속도를 비교하는 가상 풍동 | 🟢 [실험실 열기](https://limjong-uk.github.io/uk_god/uk_air/) |

## 🔥 전설의 대장간

> 마지막 한 자루를 팔아 다음 강화를 준비할까요? 아니면 보스에게 도전할까요?

곡괭이 한 자루로 시작합니다. 무기를 팔면 다음 강화에 쓸 골드와 광석을 얻고, 보관하면 사냥과 채굴에 보낼 수 있습니다. 보스를 쓰러뜨리면 낫, 도끼, 창, 검이 차례로 열립니다.

| 강화 한계 | 무기 외형 | 보스 토벌 | 자원 파견 |
| :---: | :---: | :---: | :---: |
| **+30** | **5종 × 31단계** | **10종 · 각 30초** | **사냥터 7곳 · 채굴터 5곳** |

**처음 플레이한다면** +10강 무기를 한 번 팔아 자금을 마련하세요. 첫 보스는 +10강부터 입장할 수 있습니다. 토벌 중에는 내구도가 줄지 않으니 공격과 회피에 집중하세요.

[▶ 바로 플레이](https://limjong-uk.github.io/uk_god/uk_hot/)　/　[155개 외형 둘러보기](https://limjong-uk.github.io/uk_god/uk_hot/armory.html)　/　[게임 코드](./uk_hot/js/)

<details>
<summary><strong>v1.2.0 · 초월 업데이트와 저장 방식</strong></summary>

- +26~+30강과 새 무기 외형을 추가했습니다. +21강 도전부터 실패를 누적하면 확정 강화 기회가 생깁니다.
- 기존 +25강·엔딩 보상을 지급할 때 진행도를 한 번 초기화합니다. 기본 자금에 50,000G를 더한 **51,000G**, 광석 60개, 파괴·하락 방지권 각 20장으로 시작합니다.
- 이전 패치에서 이미 보상을 받은 경우 기존 +25강 장비의 특별 내구도 표시로 수령을 확인할 수 있을 때만 초기화합니다.
- 진행도와 초기화 직전 백업은 해당 브라우저의 로컬 저장소에 남습니다. 사이트 데이터를 삭제하면 함께 사라집니다. 글로벌 명예의 전당은 별도로 유지됩니다.

</details>

## Quick Start

저장소 루트에서 Python으로 로컬 서버를 실행합니다.

```bash
git clone https://github.com/Limjong-uk/uk_god.git
cd uk_god
python3 -m http.server 8000 --bind 127.0.0.1
```

[게임 열기](http://127.0.0.1:8000/uk_hot/) · [도감 열기](http://127.0.0.1:8000/uk_hot/armory.html)

게임은 ES 모듈로 동작합니다. 3D 전투용 Three.js와 글로벌 명예의 전당은 인터넷 연결을 사용합니다.

<details>
<summary>개발자용 · 코드 구조와 테스트</summary>

| 파일 | 역할 |
| --- | --- |
| [config.js](./uk_hot/js/config.js) | 강화 확률, 판매가, 사냥터와 보스 수치 |
| [forge.js](./uk_hot/js/forge.js) | 상점, 방지권, 강화 판정 |
| [state.js](./uk_hot/js/state.js) | 저장 데이터 이전, 스탯, 명예의 전당 |
| [graphics.js](./uk_hot/js/graphics.js) · [boss3d.js](./uk_hot/js/boss3d.js) | SVG 무기와 Three.js 보스 아레나 |
| [main.js](./uk_hot/js/main.js) | 화면 전환, 전투와 파견 진행 |

Node.js 22.12 이상에서 실행할 수 있습니다.

```bash
node --test uk_hot/tests/forge.test.mjs
node uk_hot/tests/balance.mjs
```

두 번째 명령은 파견 없이 +10강 무기를 판매하는 전략을 1만 회 시뮬레이션합니다. 실제 이용자의 플레이 시간 통계와는 차이가 있습니다.

</details>

## Roadmap

- [x] **HOT** · +30강, 무기 도감, 30초 보스전, 글로벌 명예의 전당
- [ ] **HOT** · 실제 플레이 피드백으로 후반 강화 비용과 토벌 난이도 점검
- [ ] **COLD** · [파일 통계와 CSV 검증 도구](./uk_cold/)를 예제 데이터와 함께 공개
- [x] **AIR** · [Boeing 737 가상 풍동](https://limjong-uk.github.io/uk_god/uk_air/)과 SU2 해석 데이터 공개
- [ ] **AIR** · [단일 건물 주변의 바람](./uk_air/)을 풍속 단면과 3D 유선으로 비교

---

<div align="center">

**어떤 순간에 막혔나요?**<br>
게임 버그는 브라우저, 무기 종류와 강화 단계, 재현 순서를 함께 알려주세요.

[버그 신고 · 아이디어 제안](https://github.com/Limjong-uk/uk_god/issues/new)　·　[변경 기록](https://github.com/Limjong-uk/uk_god/commits/main/)

</div>
