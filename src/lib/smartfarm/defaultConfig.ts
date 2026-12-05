// SmartFarm PoC 기본 기준정보 (Notebook 확정 사양). 노드 id 는 buildScene 이 메시에 붙이는 nodeId 와 같아야 한다.
import type {FarmNode, SmartFarmConfig} from "@/types/smartfarm";

const n = (id: string, name: string, spec?: string, children?: FarmNode[]): FarmNode => ({id, name, spec, children});

export const DEFAULT_CONFIG: SmartFarmConfig = {
    params: {
        width: 1.7,
        depth: 1.55,
        height: 2.05,
        tiers: 4,
        portsPerTier: 8,
        gantryX: 0,
        gantryZ: 1.1,
        armJoints: [0, 30, 60, 0, 45, 0],
    },
    zones: [
        n("grow", "재배 구역", "4단 수평 재배", [
            n("grow-pipes", "재배 파이프", "4단 · 28~32포트 (단 수 · 단당 포트 수는 파라미터)"),
            n("grow-led", "LED 조명 바", "단별 상부 1개"),
        ]),
        n("nutrient", "양액·여과 구역", "회수 → 여과 → 버퍼 → 제공", [
            n("tanks", "3탱크", undefined, [
                n("tank-return", "회수통"),
                n("tank-buffer", "버퍼통"),
                n("tank-supply", "제공통"),
            ]),
            n("filter", "필터", "100~200 mesh"),
            n("pump", "펌프·밸브"),
            n("nozzles", "하단 직접 분사 노즐", "단별 4개"),
        ]),
        n("robot", "로봇·수확 구역", "X-Z 2축 갠트리 + 6축 암", [
            n("gantry", "X-Z 리니어 레일 갠트리", "추락 방지 브레이크 포함", [
                n("gantry-x", "X 레일 (상·하)"),
                n("gantry-z", "Z 캐리지"),
            ]),
            n("ar4", "AR4 MK5 로봇 암", "6축 (관절 각도는 파라미터)"),
            n("wrist-cam", "손목 카메라 + 보조 LED", "Eye-in-Hand"),
            n("buffer-carrier", "온보드 버퍼 캐리어", "4포트"),
            n("atc-dock", "ATC 도크", "2슬롯 · 씨드 파종 진공 흡착 모듈"),
            n("harvest-bin", "메인 수확통", "만재 감지 센서 포함"),
        ]),
        n("hvac", "공조·환기 구역", undefined, [
            n("exhaust-fans", "상단 흡·배기 팬", "2개"),
            n("circ-fan", "내부 순환 팬"),
            n("dehumidifier", "소형 제습기"),
            n("env-sensors", "환경 센서", "온·습도 · 이슬점 · CO2"),
        ]),
        n("electrical", "전장·제어 구역", "격리 전장함", [
            n("cabinet", "격리 전장함", undefined, [
                n("esp32", "ESP32-S3", "센서·펌프 I/O"),
                n("pi5", "Raspberry Pi 5", "비전 · 상위 제어"),
                n("smps", "SMPS"),
                n("drivers", "DM542T 드라이버", "갠트리 스테퍼"),
            ]),
            n("estop", "비상 정지 (E-Stop) · 인터록"),
        ]),
    ],
    connections: [
        {id: "c-supply", kind: "fluid", from: "tank-supply", to: "pump", label: "양액 공급"},
        {id: "c-pump", kind: "fluid", from: "pump", to: "nozzles", label: "분사"},
        {id: "c-return", kind: "fluid", from: "grow-pipes", to: "tank-return", label: "회수"},
        {id: "c-filter", kind: "fluid", from: "tank-return", to: "filter", label: "여과"},
        {id: "c-buffer", kind: "fluid", from: "filter", to: "tank-buffer"},
        {id: "c-exhaust", kind: "air", from: "circ-fan", to: "exhaust-fans", label: "환기"},
        {id: "c-dehum", kind: "air", from: "dehumidifier", to: "circ-fan"},
        {id: "c-pw-smps", kind: "power", from: "smps", to: "drivers"},
        {id: "c-pw-pump", kind: "power", from: "smps", to: "pump"},
        {id: "c-pw-led", kind: "power", from: "smps", to: "grow-led"},
        {id: "c-sig-gantry", kind: "signal", from: "drivers", to: "gantry-z", label: "스텝·방향"},
        {id: "c-sig-esp", kind: "signal", from: "esp32", to: "env-sensors"},
        {id: "c-sig-pi", kind: "signal", from: "pi5", to: "wrist-cam", label: "영상"},
        {id: "c-sig-estop", kind: "signal", from: "estop", to: "esp32", label: "인터록"},
    ],
};

/** 계층을 펼친 목록 (깊이 · 부모 포함) */
export function flattenNodes(zones: FarmNode[]): { node: FarmNode; depth: number; parentId?: string }[] {
    const out: { node: FarmNode; depth: number; parentId?: string }[] = [];
    const walk = (nodes: FarmNode[], depth: number, parentId?: string) => nodes.forEach((node) => {
        out.push({node, depth, parentId});
        if (node.children) walk(node.children, depth + 1, node.id);
    });
    walk(zones, 0);
    return out;
}
