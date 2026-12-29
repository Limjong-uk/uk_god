<div align="center">

<!-- 상단 배너 (나중에 실제 캡처/배너 이미지로 교체 가능) -->
<img src="./assets/banner.png" alt="uk_god banner" width="100%" />

# uk_god

**Interactive Web Games · Public Python Utilities · 3D Wind Modeling (CFD)**

<p>
  <a href="https://limjong-uk.github.io/uk_god/uk_hot/">
    <img src="https://img.shields.io/badge/Play%20Live-uk__hot-e05d44?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Play Live"/>
  </a>
  <img src="https://img.shields.io/badge/Python-uk__cold-3776ab?style=for-the-badge&logo=python&logoColor=white" alt="Python"/>
  <img src="https://img.shields.io/badge/3D%20CFD-uk__air-1f2937?style=for-the-badge&logo=linux&logoColor=white" alt="CFD"/>
</p>

<p>
  <img src="https://img.shields.io/github/repo-size/Limjong-uk/uk_god?style=flat-square&color=555" alt="Repo Size"/>
  <img src="https://img.shields.io/github/last-commit/Limjong-uk/uk_god?style=flat-square&color=0e8a16" alt="Last Commit"/>
  <img src="https://img.shields.io/github/stars/Limjong-uk/uk_god?style=flat-square&color=f59e0b" alt="Stars"/>
</p>

<p>
  <a href="#-overview">Overview</a> •
  <a href="#-uk_hot--web-games">uk_hot</a> •
  <a href="#-uk_cold--python-utilities">uk_cold</a> •
  <a href="#-uk_air--3d-wind-modeling">uk_air</a> •
  <a href="#-roadmap">Roadmap</a> •
  <a href="#-getting-started">Getting Started</a>
</p>

</div>

---

## Overview

`uk_god`은 웹 브라우저용 인터랙티브 게임, 공개용 Python 유틸리티, 그리고 3차원 바람 모델링(CFD) 관련 자료를 모듈 단위로 관리하는 통합 아카이브입니다.

| Module | Domain | Visibility | Description |
| :--- | :--- | :---: | :--- |
| **[`uk_hot`](./uk_hot)** | Web Game | `Public` | 별도 설치 없이 브라우저에서 실행되는 게임 프로젝트 |
| **[`uk_cold`](./uk_cold)** | Python / Tools | `Public` | 재사용 가능한 공개용 Python 스크립트 및 자동화 코드 |
| **[`uk_air`](./uk_air)** | 3D Wind / CFD | `Mixed` | 3차원 바람 모델링(CFD) 공개 자료 및 비공개 연구 코드 |

```text
uk_god/
├── assets/                   # README용 배너 및 실제 실행 스크린샷
│   ├── banner.png
│   ├── uk_hot_forge.png      # 담금질 미니게임 화면
│   ├── uk_hot_enhance.png    # 무기 강화소 화면
│   └── uk_air_preview.png    # CFD 유동장 시각화 결과 (공개용)
├── uk_hot/                   # 브라우저 기반 웹 게임 (HTML/CSS/JS)
│   └── index.html
├── uk_cold/                  # 공개용 Python 스크립트 및 모듈
├── uk_air/                   # 3D 바람 모델링(CFD) 공개 자료
└── README.md
