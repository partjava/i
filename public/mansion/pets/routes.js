'use strict';
    /**
     * =========================================================================
     * 3. 豪宅三层跨楼层萌宠漫游路网 (1F 客厅/厨餐/户外露台 + 2F 主卧/书房/露台 + 3F AI全景舱)
     * =========================================================================
     */
    const WAYPOINTS = {
      // 1F Outdoors & Living / Dining / Foyer
      patio_1f:      { pos: new THREE.Vector3(6.2, F1_Y + 0.04, 7.6), label: '1F 户外休闲庭院', neighbors: ['dining_1f'] },
      dining_1f:     { pos: new THREE.Vector3(3.87, F1_Y + 0.06, 4.14), label: '1F 开放式餐厨区', neighbors: ['patio_1f', 'kitchen_1f', 'foyer_1f'] },
      kitchen_1f:    { pos: new THREE.Vector3(3.68, F1_Y + 0.06, -0.6), label: '1F 大理石岛台厨房', neighbors: ['dining_1f', 'stair1_bot'] },
      foyer_1f:      { pos: new THREE.Vector3(0.2, F1_Y + 0.04, 3.8), label: '1F 主玄关大厅', neighbors: ['dining_1f', 'living_1f', 'entrySide'] },
      living_1f:     { pos: new THREE.Vector3(-3.38, F1_Y + 0.08, -.32), label: '1F 阳光大客厅', neighbors: ['foyer_1f', 'living_rug'] },
      living_rug:    { pos: new THREE.Vector3(-6.47, F1_Y + 0.08, -2.13), label: '1F 客厅羊羔绒地毯', neighbors: ['living_1f'] },

      // 1F -> 2F Floating Walnut Staircase
      stair1_bot:    { pos: new THREE.Vector3(0.5, F1_Y + 0.06, -0.8), label: '悬浮楼梯', neighbors: ['entrySide', 'kitchen_1f', 'stair1_mid'] },
      entrySide: {pos:new THREE.Vector3(-1.38,.06,2.31),label:'玄关',neighbors:['foyer_1f','stair1_bot']},
      stair1_mid:    { pos: new THREE.Vector3(0.5, F1_Y + 1.98, -2.46), label: '悬浮楼梯', neighbors: ['stair1_bot', 'stair1_top'] },
      stair1_top:    { pos: new THREE.Vector3(0.47, F2_Y + 0.07, -4.53), label: '2F 楼梯走廊', neighbors: ['stair1_mid', 'hall_2f'] },

      // 2F Master Suite, Study & Terrace
      hall_2f:       { pos: new THREE.Vector3(0.6, F2_Y + 0.04, -0.4), label: '2F 挑高连廊', neighbors: ['stair1_top', 'bedroom_2f', 'study_2f', 'terrace_2f', 'stair2_bot'] },
      bedroom_2f:    { pos: new THREE.Vector3(4.8, F2_Y + 0.05, 1.0), label: '2F 暖木主卧套房', neighbors: ['hall_2f', 'balcony_2f'] },
      balcony_2f:    { pos: new THREE.Vector3(6.2, F2_Y + 0.05, 4.9), label: '2F 主卧观景阳台', neighbors: ['bedroom_2f'] },
      study_2f:      { pos: new THREE.Vector3(-4.0, F2_Y + 0.05, -0.8), label: '2F 极客书房', neighbors: ['hall_2f', 'terrace_2f'] },
      terrace_2f:    { pos: new THREE.Vector3(-5.82, F2_Y + 0.07, 2.42), label: '2F 景观木质露台', neighbors: ['hall_2f', 'study_2f'] },

      // 2F -> 3F Architectural Staircase
      stair2_bot:    { pos: new THREE.Vector3(1.1, F2_Y + 0.06, -1.6), label: '通往3F楼梯', neighbors: ['hall_2f', 'stair2_mid'] },
      stair2_mid:    { pos: new THREE.Vector3(1.1, F2_Y + 1.98, -3), label: '通往3F楼梯', neighbors: ['stair2_bot', 'stair2_top'] },
      stair2_top:    { pos: new THREE.Vector3(1, F3_Y + 0.06, -5.04), label: '3F AI 顶层全景舱', neighbors: ['stair2_mid', 'corePass'] },

      // 3F AI Penthouse & Sky Lounge
      corePass:{pos:new THREE.Vector3(-2.34,F3_Y+.07,-3.63),label:'3F 走廊',neighbors:['stair2_top','coreWest']},
      coreWest:{pos:new THREE.Vector3(-2.32,F3_Y+.07,2.14),label:'3F 走廊',neighbors:['corePass','ai_center_3f']},
      ai_center_3f:  { pos: new THREE.Vector3(0.4, F3_Y + 0.075, 2.75), label: '3F AI 核心全景舱', neighbors: ['ai_lounge_3f', 'ai_graph_3f', 'coreWest'] },
      ai_lounge_3f:  { pos: new THREE.Vector3(4.6, F3_Y + 0.05, 1.8), label: '3F 空中花园休憩区', neighbors: ['ai_center_3f'] },
      ai_graph_3f:   { pos: new THREE.Vector3(-4.4, F3_Y + 0.05, 1.9), label: '3F 全息沙盘区', neighbors: ['ai_center_3f'] }
    };

    const PET_STOPS = [
      'living_rug', 'living_1f', 'foyer_1f', 'dining_1f', 'patio_1f',
      'bedroom_2f', 'study_2f', 'terrace_2f', 'balcony_2f',
      'ai_center_3f', 'ai_lounge_3f', 'ai_graph_3f'
    ];

    function findWaypointPath(start, goal) {
      if (start === goal) return [start];
      const q = [[start]];
      const seen = new Set([start]);
      while (q.length) {
        const path = q.shift();
        const cur = path[path.length - 1];
        for (const nxt of WAYPOINTS[cur].neighbors) {
          if (nxt === goal) return [...path, nxt];
          if (!seen.has(nxt)) {
            seen.add(nxt);
            q.push([...path, nxt]);
          }
        }
      }
      return [start];
    }
