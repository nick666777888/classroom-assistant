// ========================================
//  智慧课堂助手 — 主逻辑
// ========================================

// ===== 数据持久化 =====
const Storage = {
    get(key, fallback) {
        try {
            const data = localStorage.getItem('classroom_' + key);
            return data ? JSON.parse(data) : fallback;
        } catch { return fallback; }
    },
    set(key, value) {
        localStorage.setItem('classroom_' + key, JSON.stringify(value));
    }
};

// ===== 工具函数 =====
function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// ===== Toast 提示 =====
function showToast(message) {
    let toast = document.querySelector('.toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'toast';
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove('show'), 1800);
}

// ===== 浮动分数动画 =====
function showFloatScore(element, delta) {
    const rect = element.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'float-score ' + (delta > 0 ? 'positive' : 'negative');
    el.textContent = (delta > 0 ? '+' : '') + delta;
    el.style.left = rect.left + rect.width / 2 - 20 + 'px';
    el.style.top = rect.top - 10 + 'px';
    document.getElementById('float-score-container').appendChild(el);
    setTimeout(() => el.remove(), 900);
}

// ===== 按钮涟漪效果 =====
function addRipple(e) {
    const btn = e.currentTarget;
    const rect = btn.getBoundingClientRect();
    const ripple = document.createElement('span');
    ripple.className = 'btn-ripple';
    const size = Math.max(rect.width, rect.height);
    ripple.style.width = ripple.style.height = size + 'px';
    ripple.style.left = e.clientX - rect.left - size / 2 + 'px';
    ripple.style.top = e.clientY - rect.top - size / 2 + 'px';
    btn.appendChild(ripple);
    setTimeout(() => ripple.remove(), 500);
}

// 给所有 btn 和 score-btn 绑定涟漪
document.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn, .score-btn, .btn-quick-praise, .btn-quick-warning, .btn-quick-note');
    if (btn && !btn.disabled) {
        addRipple(e);
    }
});

// ===== 快捷键视觉弹窗 =====
const keyToastEl = document.getElementById('key-toast');
let keyToastTimer = null;

function showKeyToast(key, label) {
    keyToastEl.innerHTML = key + (label ? `<span class="key-label">${label}</span>` : '');
    keyToastEl.classList.add('show');
    clearTimeout(keyToastTimer);
    keyToastTimer = setTimeout(() => keyToastEl.classList.remove('show'), 600);
}

// ========================================
//  深色模式
// ========================================
const ThemeModule = (() => {
    const toggle = document.getElementById('theme-toggle');
    const STORAGE_KEY = 'classroom_theme';

    function getSystemPreference() {
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }

    function apply(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        toggle.innerHTML = theme === 'dark' ? '&#9728;' : '&#9790;';
        toggle.title = theme === 'dark' ? '切换到浅色模式' : '切换到深色模式';
    }

    function init() {
        const saved = localStorage.getItem(STORAGE_KEY);
        const theme = saved || getSystemPreference();
        apply(theme);
    }

    function toggleTheme() {
        const current = document.documentElement.getAttribute('data-theme') || 'light';
        const next = current === 'dark' ? 'light' : 'dark';
        // 启用全局过渡
        document.body.classList.add('theme-transitioning');
        localStorage.setItem(STORAGE_KEY, next);
        apply(next);
        showToast(next === 'dark' ? '已切换到深色模式' : '已切换到浅色模式');
        // 过渡结束后移除，避免影响正常交互性能
        setTimeout(() => document.body.classList.remove('theme-transitioning'), 600);
    }

    toggle.addEventListener('click', toggleTheme);

    // 监听系统变化（如果用户没有手动设置）
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        if (!localStorage.getItem(STORAGE_KEY)) {
            apply(e.matches ? 'dark' : 'light');
        }
    });

    init();
    return { toggleTheme };
})();

// ========================================
//  标签切换
// ========================================
function getActiveTab() {
    const active = document.querySelector('.tab-btn.active');
    return active ? active.dataset.tab : 'groups';
}

const tabLabels = { groups: '小组积分', picker: '随机点名', records: '行为记录', timer: '课堂计时' };

function switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    const btn = document.querySelector(`.tab-btn[data-tab="${tabName}"]`);
    if (btn) btn.classList.add('active');
    const content = document.getElementById(tabName);
    if (content) content.classList.add('active');
}

document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

// ========================================
//  键盘快捷键
// ========================================
document.addEventListener('keydown', (e) => {
    const tag = e.target.tagName;
    const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

    if (!isInput) {
        // 数字键切换标签
        const tabMap = { '1': 'groups', '2': 'picker', '3': 'records', '4': 'timer' };
        if (tabMap[e.key]) {
            e.preventDefault();
            switchTab(tabMap[e.key]);
            showKeyToast(e.key, tabLabels[tabMap[e.key]]);
            return;
        }

        // D 键切换深色模式
        if (e.key === 'd' || e.key === 'D') {
            e.preventDefault();
            ThemeModule.toggleTheme();
            showKeyToast('D', '切换主题');
            return;
        }

        // 空格键
        if (e.key === ' ' || e.code === 'Space') {
            e.preventDefault();
            const tab = getActiveTab();
            if (tab === 'picker') {
                document.getElementById('pick-btn').click();
                showKeyToast('Space', '点名');
            } else if (tab === 'timer') {
                const startBtn = document.getElementById('start-timer-btn');
                const pauseBtn = document.getElementById('pause-timer-btn');
                if (!pauseBtn.disabled) {
                    pauseBtn.click();
                    showKeyToast('Space', '暂停');
                } else if (!startBtn.disabled) {
                    startBtn.click();
                    showKeyToast('Space', '开始');
                }
            }
        }
    }
});

// ========================================
//  模块一：小组积分
// ========================================
const GroupModule = (() => {
    let groups = Storage.get('groups', []);
    let scoreStep = 2;
    let dragSrcIndex = null;

    function save() { Storage.set('groups', groups); }

    function render() {
        const container = document.getElementById('groups-container');
        if (groups.length === 0) {
            container.innerHTML = '<div class="empty-state"><span class="empty-state-icon">&#9733;</span>还没有小组<div class="empty-state-hint">在上方输入小组名称，按回车快速添加</div></div>';
        } else {
            container.innerHTML = groups.map((g, i) => `
                <div class="group-card" draggable="true" data-drag-index="${i}">
                    <button class="delete-group" data-index="${i}" title="删除小组">&times;</button>
                    <div class="group-name" data-index="${i}" title="双击修改名称">${escapeHtml(g.name)}</div>
                    <div class="group-score" id="score-${i}">${g.score}</div>
                    <div class="score-buttons">
                        <button class="score-btn minus" data-index="${i}" data-delta="minus">-</button>
                        <button class="score-btn plus" data-index="${i}" data-delta="plus">+</button>
                    </div>
                    <div class="drag-hint">&#8661;</div>
                </div>
            `).join('');
            // 绑定拖拽事件
            bindDragEvents();
        }
        renderLeaderboard();
    }

    function renderLeaderboard() {
        const lb = document.getElementById('leaderboard');
        if (groups.length === 0) {
            lb.innerHTML = '<div class="empty-state">添加小组后自动生成排行</div>';
            return;
        }
        const sorted = [...groups].sort((a, b) => b.score - a.score);
        const medals = ['&#127942;', '&#129352;', '&#129353;'];
        lb.innerHTML = sorted.map((g, i) => `
            <div class="leaderboard-item">
                <span class="leaderboard-rank">${i < 3 ? medals[i] : i + 1}</span>
                <span class="leaderboard-name">${escapeHtml(g.name)}</span>
                <span class="leaderboard-score">${g.score} 分</span>
            </div>
        `).join('');
    }

    // ---- 双击改名 ----
    function startRename(index, nameEl) {
        const currentName = groups[index].name;
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'rename-input';
        input.value = currentName;
        input.maxLength = 20;
        nameEl.replaceWith(input);
        input.focus();
        input.select();

        function finishRename() {
            const newName = input.value.trim();
            if (newName && newName !== currentName) {
                if (groups.some((g, i) => i !== index && g.name === newName)) {
                    showToast('小组名称已存在');
                } else {
                    groups[index].name = newName;
                    save();
                    showToast(`已改名为「${newName}」`);
                }
            }
            render();
        }

        input.addEventListener('blur', finishRename, { once: true });
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { input.blur(); }
            if (e.key === 'Escape') { input.value = currentName; input.blur(); }
        });
    }

    // ---- 拖拽排序 ----
    function bindDragEvents() {
        const cards = document.querySelectorAll('.group-card[draggable]');
        cards.forEach(card => {
            card.addEventListener('dragstart', onDragStart);
            card.addEventListener('dragover', onDragOver);
            card.addEventListener('dragenter', onDragEnter);
            card.addEventListener('dragleave', onDragLeave);
            card.addEventListener('drop', onDrop);
            card.addEventListener('dragend', onDragEnd);
        });
    }

    function onDragStart(e) {
        dragSrcIndex = parseInt(this.dataset.dragIndex);
        this.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', dragSrcIndex);
    }

    function onDragOver(e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    }

    function onDragEnter(e) {
        e.preventDefault();
        this.classList.add('drag-over');
    }

    function onDragLeave() {
        this.classList.remove('drag-over');
    }

    function onDrop(e) {
        e.preventDefault();
        this.classList.remove('drag-over');
        const targetIndex = parseInt(this.dataset.dragIndex);
        if (dragSrcIndex !== null && dragSrcIndex !== targetIndex) {
            // 移动元素
            const [moved] = groups.splice(dragSrcIndex, 1);
            groups.splice(targetIndex, 0, moved);
            save();
            render();
            showToast('排序已更新');
        }
    }

    function onDragEnd() {
        this.classList.remove('dragging');
        document.querySelectorAll('.group-card').forEach(c => c.classList.remove('drag-over'));
        dragSrcIndex = null;
    }

    // ---- 添加小组 ----
    function addGroup() {
        const input = document.getElementById('group-name-input');
        const name = input.value.trim();
        if (!name) return showToast('请输入小组名称');
        if (groups.some(g => g.name === name)) return showToast('小组名称已存在');
        groups.push({ name, score: 0 });
        save();
        render();
        const cards = document.querySelectorAll('.group-card');
        const lastCard = cards[cards.length - 1];
        if (lastCard) {
            lastCard.classList.add('anim-in');
            lastCard.addEventListener('animationend', () => lastCard.classList.remove('anim-in'), { once: true });
        }
        input.value = '';
        showToast(`已添加「${name}」`);
    }

    // ---- 步长选择 ----
    document.querySelectorAll('.step-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.step-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            scoreStep = parseInt(btn.dataset.step);
        });
    });

    // ---- 点击事件委托 ----
    document.getElementById('groups-container').addEventListener('click', (e) => {
        // 忽略改名输入框上的点击
        if (e.target.classList.contains('rename-input')) return;

        const btn = e.target.closest('[data-index]');
        if (!btn) return;
        const index = parseInt(btn.dataset.index);

        // 删除
        if (btn.classList.contains('delete-group')) {
            if (confirm(`确定删除小组「${groups[index].name}」？`)) {
                const card = btn.closest('.group-card');
                card.classList.add('anim-out');
                card.addEventListener('animationend', () => {
                    groups.splice(index, 1);
                    save();
                    render();
                    showToast('小组已删除');
                }, { once: true });
            }
            return;
        }

        // 加减分
        if (btn.dataset.delta) {
            const delta = btn.dataset.delta === 'plus' ? scoreStep : -scoreStep;
            groups[index].score += delta;
            save();
            showFloatScore(btn, delta);
            render();

            const scoreEl = document.getElementById(`score-${index}`);
            if (scoreEl) {
                scoreEl.classList.add(delta > 0 ? 'bump-up' : 'bump-down');
                setTimeout(() => scoreEl.classList.remove('bump-up', 'bump-down'), 400);
            }
        }
    });

    // ---- 双击改名 ----
    document.getElementById('groups-container').addEventListener('dblclick', (e) => {
        const nameEl = e.target.closest('.group-name');
        if (!nameEl) return;
        const index = parseInt(nameEl.dataset.index);
        startRename(index, nameEl);
    });

    document.getElementById('add-group-btn').addEventListener('click', addGroup);
    document.getElementById('group-name-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') addGroup();
    });

    document.getElementById('reset-scores-btn').addEventListener('click', () => {
        if (groups.length === 0) return;
        if (confirm('确定重置所有小组的积分为 0？')) {
            groups.forEach(g => g.score = 0);
            save();
            render();
            showToast('所有积分已重置');
        }
    });

    render();
})();

// ========================================
//  模块二：随机点名
// ========================================
const PickerModule = (() => {
    let students = Storage.get('students', []);
    let isPicking = false;

    function save() { Storage.set('students', students); }

    function updateCount() {
        document.getElementById('student-count').textContent = students.length;
    }

    function render() {
        const list = document.getElementById('student-list');
        if (students.length === 0) {
            list.innerHTML = '<div class="empty-state"><span class="empty-state-icon">&#128100;</span>还没有学生<div class="empty-state-hint">添加学生后即可开始点名</div></div>';
        } else {
            list.innerHTML = students.map((s, i) => `
                <span class="student-tag">
                    ${escapeHtml(s)}
                    <button class="remove-student" data-index="${i}">&times;</button>
                </span>
            `).join('');
        }
        updateCount();
    }

    function addStudent() {
        const input = document.getElementById('student-name-input');
        const name = input.value.trim();
        if (!name) return showToast('请输入学生姓名');
        if (students.includes(name)) return showToast('该学生已存在');
        students.push(name);
        save();
        render();
        input.value = '';
        input.focus();
    }

    function batchAdd() {
        const textarea = document.getElementById('batch-student-input');
        const names = textarea.value.split('\n').map(n => n.trim()).filter(n => n);
        if (names.length === 0) return showToast('请输入学生姓名');
        let added = 0;
        names.forEach(name => {
            if (!students.includes(name)) { students.push(name); added++; }
        });
        save();
        render();
        textarea.value = '';
        showToast(`已添加 ${added} 名学生${names.length - added > 0 ? `，${names.length - added} 名重复已跳过` : ''}`);
    }

    function pickRandom() {
        if (isPicking) return;
        if (students.length === 0) return showToast('请先添加学生（展开下方名单管理）');
        const count = Math.min(parseInt(document.getElementById('pick-count').value) || 1, students.length);
        const pickBtn = document.getElementById('pick-btn');
        const display = document.getElementById('picker-display');
        const track = document.getElementById('picker-slot-track');
        const finalEl = document.getElementById('picker-result-final');

        isPicking = true;
        pickBtn.disabled = true;

        // 清除上次状态
        display.classList.remove('revealed', 'shake');
        finalEl.classList.remove('show', 'rainbow');
        finalEl.textContent = '';
        display.classList.add('rolling');

        // 生成最终结果
        const shuffled = [...students].sort(() => Math.random() - 0.5);
        const picked = shuffled.slice(0, count);

        // 构建滚筒 — 随机名字序列 + 最终结果在最后
        const slotNames = [];
        const totalSlots = 25; // 滚过的名字数量
        for (let i = 0; i < totalSlots; i++) {
            slotNames.push(students[Math.floor(Math.random() * students.length)]);
        }
        // 最后一个是真正结果（多人时显示第一个抽中的）
        slotNames.push(picked[0]);

        // 渲染滚筒
        track.innerHTML = slotNames.map((name, i) => {
            const isLast = i === slotNames.length - 1;
            return `<div class="picker-slot-item ${isLast ? 'active' : ''}">${escapeHtml(name)}</div>`;
        }).join('');

        // 计算滚动距离（每项100px高）
        const itemHeight = 100;
        const totalDistance = (slotNames.length - 1) * itemHeight;

        // 起始位置
        track.style.transition = 'none';
        track.style.transform = 'translateY(0)';

        // 下一帧开始滚动
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                // 使用 CSS transition 做减速滚动
                track.style.transition = `transform 2s cubic-bezier(0.15, 0.6, 0.25, 1)`;
                track.style.transform = `translateY(-${totalDistance}px)`;
            });
        });

        // 滚动结束后揭晓
        setTimeout(() => {
            display.classList.remove('rolling');

            // 震动
            display.classList.add('shake');

            // 短暂停顿制造悬念
            setTimeout(() => {
                // 隐藏滚筒，显示最终结果
                track.style.opacity = '0';
                const resultText = count > 1 ? picked.join('、') : picked[0];
                finalEl.textContent = resultText;
                finalEl.classList.add('show', 'rainbow');

                // 光效
                display.classList.add('revealed');

                // 彩带爆炸（加量版）
                launchConfetti(display, 60);

                // 恢复
                pickBtn.disabled = false;
                isPicking = false;

                setTimeout(() => {
                    display.classList.remove('shake');
                }, 400);

                // 2.5秒后彩虹效果停止，变为白色常驻
                setTimeout(() => {
                    finalEl.classList.remove('rainbow');
                }, 2500);

            }, 300); // 悬念停顿
        }, 2100); // 滚动时长 + 缓冲
    }

    // 重置点名显示区
    function resetPickerDisplay() {
        const track = document.getElementById('picker-slot-track');
        const finalEl = document.getElementById('picker-result-final');
        const display = document.getElementById('picker-display');
        track.style.transition = 'none';
        track.style.transform = 'translateY(0)';
        track.style.opacity = '1';
        track.innerHTML = '<div class="picker-slot-item picker-placeholder">点击下方按钮 或 按空格键</div>';
        finalEl.classList.remove('show', 'rainbow');
        finalEl.textContent = '';
        display.classList.remove('rolling', 'revealed', 'shake');
    }

    // 彩带爆炸（可控数量）
    function launchConfetti(container, amount) {
        const colors = ['#FF6B6B','#FFE66D','#4ECDC4','#45B7D1','#96E6A1','#DDA0DD','#F39C12','#FF8C42','#3498DB','#E74C3C','#A29BFE'];
        const rect = container.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;

        for (let i = 0; i < amount; i++) {
            const particle = document.createElement('div');
            const color = colors[Math.floor(Math.random() * colors.length)];
            const size = 5 + Math.random() * 10;
            const shapes = ['50%', '2px', '0']; // circle, rect, diamond
            const shape = shapes[Math.floor(Math.random() * shapes.length)];

            particle.style.cssText = `
                position: fixed;
                width: ${size}px;
                height: ${shape === '50%' ? size : size * (1 + Math.random() * 2)}px;
                background: ${color};
                border-radius: ${shape};
                pointer-events: none;
                z-index: 9999;
                left: ${cx}px;
                top: ${cy}px;
            `;
            document.body.appendChild(particle);

            const angle = (Math.PI * 2 * i) / amount + (Math.random() - 0.5) * 0.8;
            const velocity = 250 + Math.random() * 400;
            const vx = Math.cos(angle) * velocity;
            const vy = Math.sin(angle) * velocity - 200;
            const rotation = Math.random() * 1080 - 540;

            particle.animate([
                { transform: 'translate(0,0) rotate(0deg) scale(1)', opacity: 1 },
                { transform: `translate(${vx * 0.6}px, ${vy * 0.3}px) rotate(${rotation * 0.5}deg) scale(1.1)`, opacity: 1, offset: 0.3 },
                { transform: `translate(${vx}px, ${vy + 500}px) rotate(${rotation}deg) scale(0)`, opacity: 0 }
            ], {
                duration: 1000 + Math.random() * 600,
                easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
                fill: 'forwards'
            }).onfinish = () => particle.remove();
        }
    }

    document.getElementById('add-student-btn').addEventListener('click', addStudent);
    document.getElementById('student-name-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') addStudent();
    });
    document.getElementById('batch-add-btn').addEventListener('click', batchAdd);
    document.getElementById('pick-btn').addEventListener('click', pickRandom);

    document.getElementById('student-list').addEventListener('click', (e) => {
        const btn = e.target.closest('.remove-student');
        if (!btn) return;
        const index = parseInt(btn.dataset.index);
        const tag = btn.closest('.student-tag');
        tag.classList.add('anim-out');
        tag.addEventListener('animationend', () => {
            students.splice(index, 1);
            save();
            render();
        }, { once: true });
    });

    document.getElementById('clear-students-btn').addEventListener('click', () => {
        if (students.length === 0) return;
        if (confirm('确定清空所有学生名单？')) {
            students = [];
            save();
            render();
            resetPickerDisplay();
            showToast('名单已清空');
        }
    });

    render();
})();

// ========================================
//  模块三：行为记录
// ========================================
const RecordModule = (() => {
    let records = Storage.get('records', []);
    let currentFilter = 'all';
    let searchQuery = '';
    let selectedIndices = new Set();
    let editingIndex = -1;
    const typeLabels = { praise: '表扬', warning: '提醒', note: '备注' };

    function save() { Storage.set('records', records); }

    function getFiltered() {
        return records.filter((r, i) => {
            if (currentFilter !== 'all' && r.type !== currentFilter) return false;
            if (searchQuery && !r.student.includes(searchQuery) && !(r.detail && r.detail.includes(searchQuery))) return false;
            return true;
        });
    }

    function updateSelectionUI() {
        const count = selectedIndices.size;
        document.getElementById('selected-count').textContent = count;
        const batchEl = document.getElementById('batch-actions');
        batchEl.classList.toggle('has-selection', count > 0);
    }

    function render() {
        const list = document.getElementById('records-list');
        const filtered = getFiltered();

        // 统计
        const statsEl = document.getElementById('record-stats');
        if (records.length > 0) {
            const praise = records.filter(r => r.type === 'praise').length;
            const warning = records.filter(r => r.type === 'warning').length;
            statsEl.textContent = `(共 ${records.length} 条：表扬 ${praise} / 提醒 ${warning})`;
        } else {
            statsEl.textContent = '';
        }

        if (filtered.length === 0) {
            list.innerHTML = '<div class="empty-state"><span class="empty-state-icon">&#128221;</span>暂无记录<div class="empty-state-hint">在上方输入姓名，点击表扬/提醒快速添加</div></div>';
            selectedIndices.clear();
            updateSelectionUI();
            return;
        }

        list.innerHTML = filtered.map((r) => {
            const idx = records.indexOf(r);
            const checked = selectedIndices.has(idx) ? 'checked' : '';

            // 编辑模式
            if (idx === editingIndex) {
                return `
                    <div class="record-item" data-type="${r.type}">
                        <div class="record-edit-inline">
                            <input type="text" class="edit-student" value="${escapeHtml(r.student)}" maxlength="20" placeholder="姓名">
                            <select class="edit-type">
                                <option value="praise" ${r.type === 'praise' ? 'selected' : ''}>表扬</option>
                                <option value="warning" ${r.type === 'warning' ? 'selected' : ''}>提醒</option>
                                <option value="note" ${r.type === 'note' ? 'selected' : ''}>备注</option>
                            </select>
                            <input type="text" class="edit-detail" value="${escapeHtml(r.detail || '')}" maxlength="100" placeholder="内容（可选）">
                            <div class="record-edit-actions">
                                <button class="save-edit" data-index="${idx}">保存</button>
                                <button class="cancel-edit">取消</button>
                            </div>
                        </div>
                    </div>
                `;
            }

            return `
                <div class="record-item" data-type="${r.type}">
                    <input type="checkbox" class="record-checkbox" data-index="${idx}" ${checked}>
                    <button class="edit-record" data-index="${idx}">编辑</button>
                    <button class="delete-record" data-index="${idx}">&times;</button>
                    <span class="record-badge ${r.type}">${typeLabels[r.type]}</span>
                    <div class="record-info">
                        <div class="record-student-name">${escapeHtml(r.student)}</div>
                        ${r.detail ? `<div class="record-detail">${escapeHtml(r.detail)}</div>` : ''}
                    </div>
                    <span class="record-time">${r.time}</span>
                </div>
            `;
        }).join('');

        updateSelectionUI();
    }

    function addRecord(type) {
        const studentInput = document.getElementById('record-student');
        const detailInput = document.getElementById('record-detail');
        const student = studentInput.value.trim();
        const detail = detailInput.value.trim();

        if (!student) {
            showToast('请输入学生姓名');
            studentInput.focus();
            return;
        }

        const now = new Date();
        const time = `${now.getMonth() + 1}/${now.getDate()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

        records.unshift({ student, type, detail, time });
        save();
        render();

        detailInput.value = '';
        showToast(`${student} - ${typeLabels[type]}`);
    }

    // 快速记录按钮
    document.querySelectorAll('.quick-record-actions button').forEach(btn => {
        btn.addEventListener('click', () => addRecord(btn.dataset.type));
    });

    document.getElementById('record-detail').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') addRecord('praise');
    });

    // 过滤器
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            selectedIndices.clear();
            render();
        });
    });

    // 搜索
    document.getElementById('record-search').addEventListener('input', (e) => {
        searchQuery = e.target.value.trim();
        selectedIndices.clear();
        render();
    });

    // 点击事件委托 — 删除、编辑、勾选、保存、取消
    document.getElementById('records-list').addEventListener('click', (e) => {
        // 删除
        const delBtn = e.target.closest('.delete-record');
        if (delBtn) {
            const index = parseInt(delBtn.dataset.index);
            const item = delBtn.closest('.record-item');
            item.classList.add('anim-out');
            item.addEventListener('animationend', () => {
                records.splice(index, 1);
                selectedIndices.delete(index);
                save();
                render();
            }, { once: true });
            return;
        }

        // 编辑
        const editBtn = e.target.closest('.edit-record');
        if (editBtn) {
            editingIndex = parseInt(editBtn.dataset.index);
            render();
            // 聚焦到姓名输入框
            const nameInput = document.querySelector('.edit-student');
            if (nameInput) nameInput.focus();
            return;
        }

        // 保存编辑
        const saveBtn = e.target.closest('.save-edit');
        if (saveBtn) {
            const idx = parseInt(saveBtn.dataset.index);
            const container = saveBtn.closest('.record-edit-inline');
            const student = container.querySelector('.edit-student').value.trim();
            const type = container.querySelector('.edit-type').value;
            const detail = container.querySelector('.edit-detail').value.trim();
            if (!student) return showToast('姓名不能为空');
            records[idx].student = student;
            records[idx].type = type;
            records[idx].detail = detail;
            editingIndex = -1;
            save();
            render();
            showToast('记录已更新');
            return;
        }

        // 取消编辑
        const cancelBtn = e.target.closest('.cancel-edit');
        if (cancelBtn) {
            editingIndex = -1;
            render();
            return;
        }

        // 勾选框
        const checkbox = e.target.closest('.record-checkbox');
        if (checkbox) {
            const idx = parseInt(checkbox.dataset.index);
            if (checkbox.checked) {
                selectedIndices.add(idx);
            } else {
                selectedIndices.delete(idx);
            }
            updateSelectionUI();
            return;
        }
    });

    // 编辑模式下回车保存
    document.getElementById('records-list').addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && editingIndex >= 0) {
            const saveBtn = document.querySelector('.save-edit');
            if (saveBtn) saveBtn.click();
        }
        if (e.key === 'Escape' && editingIndex >= 0) {
            editingIndex = -1;
            render();
        }
    });

    // 全选
    document.getElementById('select-all-checkbox').addEventListener('change', (e) => {
        const filtered = getFiltered();
        if (e.target.checked) {
            filtered.forEach(r => selectedIndices.add(records.indexOf(r)));
        } else {
            selectedIndices.clear();
        }
        render();
    });

    // 批量删除
    document.getElementById('batch-delete-btn').addEventListener('click', () => {
        if (selectedIndices.size === 0) return showToast('请先勾选要删除的记录');
        if (!confirm(`确定删除选中的 ${selectedIndices.size} 条记录？`)) return;
        // 从大到小排序索引，避免删除时索引错位
        const sorted = [...selectedIndices].sort((a, b) => b - a);
        sorted.forEach(i => records.splice(i, 1));
        selectedIndices.clear();
        document.getElementById('select-all-checkbox').checked = false;
        save();
        render();
        showToast(`已删除 ${sorted.length} 条记录`);
    });

    // 清空全部
    document.getElementById('clear-records-btn').addEventListener('click', () => {
        if (records.length === 0) return;
        if (confirm('确定清空所有行为记录？此操作不可恢复。')) {
            records = [];
            selectedIndices.clear();
            document.getElementById('select-all-checkbox').checked = false;
            save();
            render();
            showToast('所有记录已清空');
        }
    });

    render();
})();

// ========================================
//  模块四：课堂计时器
// ========================================
const TimerModule = (() => {
    let totalSeconds = 300;
    let remainingSeconds = 300;
    let timerInterval = null;
    let isRunning = false;

    const minutesEl = document.getElementById('timer-minutes');
    const secondsEl = document.getElementById('timer-seconds');
    const display = document.getElementById('timer-display');
    const progressBar = document.getElementById('timer-progress');
    const labelEl = document.getElementById('timer-label');
    const startBtn = document.getElementById('start-timer-btn');
    const pauseBtn = document.getElementById('pause-timer-btn');
    const resetBtn = document.getElementById('reset-timer-btn');

    function updateDisplay() {
        const m = Math.floor(remainingSeconds / 60);
        const s = remainingSeconds % 60;
        minutesEl.textContent = String(m).padStart(2, '0');
        secondsEl.textContent = String(s).padStart(2, '0');

        const pct = totalSeconds > 0 ? (remainingSeconds / totalSeconds) * 100 : 100;
        progressBar.style.width = pct + '%';

        if (remainingSeconds <= 10 && remainingSeconds > 0) {
            display.classList.add('warning');
        } else {
            display.classList.remove('warning');
        }

        if (isRunning) {
            document.title = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')} - 智慧课堂助手`;
        }
    }

    function setTime(seconds) {
        stop();
        totalSeconds = seconds;
        remainingSeconds = seconds;
        updateDisplay();
        startBtn.disabled = false;
        labelEl.textContent = '就绪';
        display.classList.remove('running');
    }

    function start() {
        if (remainingSeconds <= 0) return;
        isRunning = true;
        startBtn.disabled = true;
        pauseBtn.disabled = false;
        display.classList.add('running');
        labelEl.textContent = '计时中...';

        timerInterval = setInterval(() => {
            remainingSeconds--;
            updateDisplay();
            if (remainingSeconds <= 0) {
                stop();
                display.classList.add('warning');
                labelEl.textContent = '时间到！';
                document.title = '时间到！ - 智慧课堂助手';
                showToast('时间到！');
                try {
                    const audio = document.getElementById('alarm-sound');
                    audio.currentTime = 0;
                    audio.play().catch(() => {});
                } catch {}
                let flashCount = 0;
                const flashInterval = setInterval(() => {
                    display.style.opacity = display.style.opacity === '0.3' ? '1' : '0.3';
                    flashCount++;
                    if (flashCount > 10) {
                        clearInterval(flashInterval);
                        display.style.opacity = '1';
                    }
                }, 300);
            }
        }, 1000);
    }

    function pause() {
        if (!isRunning) return;
        clearInterval(timerInterval);
        isRunning = false;
        startBtn.disabled = false;
        pauseBtn.disabled = true;
        startBtn.textContent = '继续';
        display.classList.remove('running');
        labelEl.textContent = '已暂停';
    }

    function stop() {
        clearInterval(timerInterval);
        isRunning = false;
        startBtn.disabled = false;
        pauseBtn.disabled = true;
        startBtn.textContent = '开始计时';
        display.classList.remove('running');
        document.title = '智慧课堂助手 - 教师课堂管理工具';
    }

    function reset() {
        stop();
        remainingSeconds = totalSeconds;
        updateDisplay();
        display.classList.remove('warning');
        labelEl.textContent = '就绪';
    }

    document.querySelectorAll('.preset-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const seconds = parseInt(btn.dataset.time);
            setTime(seconds);
            document.getElementById('custom-minutes').value = Math.floor(seconds / 60);
            document.getElementById('custom-seconds').value = seconds % 60;
        });
    });

    document.getElementById('set-timer-btn').addEventListener('click', () => {
        const m = parseInt(document.getElementById('custom-minutes').value) || 0;
        const s = parseInt(document.getElementById('custom-seconds').value) || 0;
        if (m === 0 && s === 0) return showToast('请设置时间');
        setTime(m * 60 + s);
        document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
        showToast(`已设置 ${m} 分 ${s} 秒`);
    });

    startBtn.addEventListener('click', start);
    pauseBtn.addEventListener('click', pause);
    resetBtn.addEventListener('click', reset);

    updateDisplay();
})();
