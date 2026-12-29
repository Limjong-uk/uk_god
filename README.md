# uk_god

**uk_god**은 게임, 공개 유틸리티 코드, 그리고 3차원 바람 모델링(CFD) 연구 자료를 한곳에 정리한 메인 아카이브 저장소입니다.

---

## 🗺️ Repository Architecture

```mermaid
flowchart TD
    Root["#uk_god<br/>(Main Hub)"]
    Hot["🔥 uk_hot<br/>Web Games & Interactive Projects"]
    Cold["❄️ uk_cold<br/>Public Python Scripts & Tools"]
    Air["🌬️ uk_air<br/>3D Wind Modeling & CFD"]

    Root --> Hot
    Root --> Cold
    Root --> Air

    Hot --> H1["전설의 대장간: 무기 강화하기 v2.0<br/>(HTML/CSS/JS)"]
    Cold --> C1["공개용 Python 코드 및 자동화 스크립트"]
    Air --> A1["공개 자료 (Docs / Results)"]
    Air --> A2["비공개 코드 (Private Research Code)"]
