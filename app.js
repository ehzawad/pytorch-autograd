// Graph state
let currentExample = null;
let nodes = [];
let edges = [];
let forwardStep = 0;
let backwardStep = 0;
let isForwardComplete = false;
let isBackwardComplete = false;
let backwardInterval = null;
let formulaSteps = [];

// Canvas setup
const canvas = document.getElementById('graphCanvas');
const ctx = canvas.getContext('2d');
let scale = 1;
let offsetX = 0;
let offsetY = 0;

// Set canvas size
function resizeCanvas() {
  canvas.width = canvas.offsetWidth;
  canvas.height = canvas.offsetHeight;
  draw();
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Colors
const COLORS = {
  notComputed: '#e0e0e0',
  computing: '#2196f3',
  computedForward: '#4caf50',
  computingGradient: '#ff9800',
  gradientComputed: '#9c27b0',
  edge: '#999999',
  edgeActive: '#2196f3',
  text: getComputedStyle(document.documentElement).getPropertyValue('--color-text').trim()
};

// Example definitions
const EXAMPLES = {
  simple: {
    name: 'Simple Expression',
    description: 'z = x*y; w = z+x; loss = w²',
    inputs: 2,
    outputs: 1,
    nodes: [
      { id: 'x', type: 'input', label: 'x', value: 2.0, x: 100, y: 150 },
      { id: 'y', type: 'input', label: 'y', value: 3.0, x: 100, y: 250 },
      { id: 'mul', type: 'op', label: '×', op: 'multiply', x: 250, y: 200 },
      { id: 'z', type: 'var', label: 'z', x: 400, y: 200 },
      { id: 'add', type: 'op', label: '+', op: 'add', x: 550, y: 150 },
      { id: 'w', type: 'var', label: 'w', x: 700, y: 150 },
      { id: 'square', type: 'op', label: '²', op: 'square', x: 850, y: 150 },
      { id: 'loss', type: 'output', label: 'loss', x: 1000, y: 150 }
    ],
    edges: [
      { from: 'x', to: 'mul' },
      { from: 'y', to: 'mul' },
      { from: 'mul', to: 'z' },
      { from: 'z', to: 'add' },
      { from: 'x', to: 'add' },
      { from: 'add', to: 'w' },
      { from: 'w', to: 'square' },
      { from: 'square', to: 'loss' }
    ],
    code: `x = torch.tensor(2.0, requires_grad=True)
y = torch.tensor(3.0, requires_grad=True)
z = x * y
w = z + x
loss = w ** 2
loss.backward()
print(f"∂loss/∂x = {x.grad}")  # 112.0
print(f"∂loss/∂y = {y.grad}")  # 64.0`
  },
  neural: {
    name: 'Mini Neural Network',
    description: 'Two-layer network with ReLU',
    inputs: 5,
    outputs: 1,
    nodes: [
      { id: 'x1', type: 'input', label: 'x₁', value: 1.0, x: 100, y: 100 },
      { id: 'x2', type: 'input', label: 'x₂', value: 0.5, x: 100, y: 200 },
      { id: 'x3', type: 'input', label: 'x₃', value: -0.5, x: 100, y: 300 },
      { id: 'w1', type: 'param', label: 'w₁', value: 0.5, x: 100, y: 400 },
      { id: 'w2', type: 'param', label: 'w₂', value: 0.3, x: 200, y: 450 },
      { id: 'w3', type: 'param', label: 'w₃', value: 0.8, x: 300, y: 450 },
      { id: 'mul1', type: 'op', label: '×', op: 'multiply', x: 250, y: 150 },
      { id: 'mul2', type: 'op', label: '×', op: 'multiply', x: 350, y: 250 },
      { id: 'mul3', type: 'op', label: '×', op: 'multiply', x: 450, y: 350 },
      { id: 'h1', type: 'var', label: 'h₁', x: 550, y: 200 },
      { id: 'h2', type: 'var', label: 'h₂', x: 550, y: 350 },
      { id: 'relu1', type: 'op', label: 'ReLU', op: 'relu', x: 700, y: 200 },
      { id: 'relu2', type: 'op', label: 'ReLU', op: 'relu', x: 700, y: 350 },
      { id: 'a1', type: 'var', label: 'a₁', x: 850, y: 200 },
      { id: 'a2', type: 'var', label: 'a₂', x: 850, y: 350 },
      { id: 'add', type: 'op', label: '+', op: 'add', x: 1000, y: 275 },
      { id: 'y', type: 'var', label: 'y', x: 1150, y: 275 },
      { id: 'loss', type: 'output', label: 'loss', x: 1300, y: 275 }
    ],
    edges: [
      { from: 'x1', to: 'mul1' },
      { from: 'w1', to: 'mul1' },
      { from: 'x2', to: 'mul2' },
      { from: 'w2', to: 'mul2' },
      { from: 'mul1', to: 'h1' },
      { from: 'mul2', to: 'h1' },
      { from: 'h1', to: 'relu1' },
      { from: 'x3', to: 'mul3' },
      { from: 'w3', to: 'mul3' },
      { from: 'mul3', to: 'h2' },
      { from: 'h2', to: 'relu2' },
      { from: 'relu1', to: 'a1' },
      { from: 'relu2', to: 'a2' },
      { from: 'a1', to: 'add' },
      { from: 'a2', to: 'add' },
      { from: 'add', to: 'y' },
      { from: 'y', to: 'loss' }
    ],
    code: `# 1 input feature + 4 parameters = 5 total inputs with gradients
x = torch.tensor(1.0)  # input feature
w1 = torch.tensor(0.5, requires_grad=True)
w2 = torch.tensor(0.3, requires_grad=True)
b1 = torch.tensor(0.1, requires_grad=True)
b2 = torch.tensor(0.8, requires_grad=True)

h = w1 * x + b1
a1 = torch.relu(h)
a2 = torch.relu(w2 * x + b2)
y = a1 + a2
loss = y ** 2
loss.backward()  # ONE backward pass computes all 4 parameter gradients!
print(f"∂loss/∂w1 = {w1.grad}, ∂loss/∂w2 = {w2.grad}")`
  },
  multioutput: {
    name: 'Multi-output Function',
    description: '2 inputs → 3 outputs',
    inputs: 2,
    outputs: 3,
    nodes: [
      { id: 'x', type: 'input', label: 'x', value: 2.0, x: 150, y: 200 },
      { id: 'y', type: 'input', label: 'y', value: 3.0, x: 150, y: 350 },
      { id: 'sq1', type: 'op', label: '²', op: 'square', x: 350, y: 100 },
      { id: 'add1', type: 'op', label: '+', op: 'add', x: 550, y: 100 },
      { id: 'out1', type: 'output', label: 'out₁', x: 700, y: 100 },
      { id: 'mul', type: 'op', label: '×', op: 'multiply', x: 450, y: 275 },
      { id: 'out2', type: 'output', label: 'out₂', x: 700, y: 275 },
      { id: 'sq2', type: 'op', label: '²', op: 'square', x: 450, y: 450 },
      { id: 'out3', type: 'output', label: 'out₃', x: 700, y: 450 }
    ],
    edges: [
      { from: 'x', to: 'sq1' },
      { from: 'sq1', to: 'add1' },
      { from: 'y', to: 'add1' },
      { from: 'add1', to: 'out1' },
      { from: 'x', to: 'mul' },
      { from: 'y', to: 'mul' },
      { from: 'mul', to: 'out2' },
      { from: 'y', to: 'sq2' },
      { from: 'sq2', to: 'out3' }
    ],
    code: `x = torch.tensor(2.0, requires_grad=True)
y = torch.tensor(3.0, requires_grad=True)
out1 = x**2 + y
out2 = x * y
out3 = y**2
# Multiple outputs: need separate backward calls
# or use grad() for Jacobian
print(f"Outputs: {[out1, out2, out3]}")`
  },
  deep: {
    name: 'Deep Network',
    description: '4 parameters, 1 loss with tanh',
    inputs: 5,
    outputs: 1,
    nodes: [
      { id: 'x', type: 'input', label: 'x', value: 1.5, x: 100, y: 150 },
      { id: 'w1', type: 'param', label: 'w₁', value: 0.5, x: 100, y: 250 },
      { id: 'b1', type: 'param', label: 'b₁', value: 0.1, x: 100, y: 350 },
      { id: 'mul1', type: 'op', label: '×', op: 'multiply', x: 250, y: 200 },
      { id: 'add1', type: 'op', label: '+', op: 'add', x: 400, y: 275 },
      { id: 'h', type: 'var', label: 'h', x: 550, y: 275 },
      { id: 'tanh', type: 'op', label: 'tanh', op: 'tanh', x: 700, y: 275 },
      { id: 'a', type: 'var', label: 'a', x: 850, y: 275 },
      { id: 'w2', type: 'param', label: 'w₂', value: 0.8, x: 850, y: 400 },
      { id: 'b2', type: 'param', label: 'b₂', value: -0.2, x: 1000, y: 450 },
      { id: 'mul2', type: 'op', label: '×', op: 'multiply', x: 1000, y: 300 },
      { id: 'add2', type: 'op', label: '+', op: 'add', x: 1150, y: 350 },
      { id: 'out', type: 'var', label: 'out', x: 1300, y: 350 },
      { id: 'sq', type: 'op', label: '²', op: 'square', x: 1450, y: 350 },
      { id: 'loss', type: 'output', label: 'loss', x: 1600, y: 350 }
    ],
    edges: [
      { from: 'x', to: 'mul1' },
      { from: 'w1', to: 'mul1' },
      { from: 'mul1', to: 'add1' },
      { from: 'b1', to: 'add1' },
      { from: 'add1', to: 'h' },
      { from: 'h', to: 'tanh' },
      { from: 'tanh', to: 'a' },
      { from: 'a', to: 'mul2' },
      { from: 'w2', to: 'mul2' },
      { from: 'mul2', to: 'add2' },
      { from: 'b2', to: 'add2' },
      { from: 'add2', to: 'out' },
      { from: 'out', to: 'sq' },
      { from: 'sq', to: 'loss' }
    ],
    code: `x = torch.tensor(1.5)
w1 = torch.tensor(0.5, requires_grad=True)
b1 = torch.tensor(0.1, requires_grad=True)
w2 = torch.tensor(0.8, requires_grad=True)
b2 = torch.tensor(-0.2, requires_grad=True)
h = w1 * x + b1
a = torch.tanh(h)
out = w2 * a + b2
loss = out ** 2
loss.backward()
print(f"∂loss/∂w1 = {w1.grad}")
print(f"∂loss/∂b1 = {b1.grad}")`
  }
};

// Load example
function loadExample(exampleKey) {
  currentExample = exampleKey;
  const example = EXAMPLES[exampleKey];
  
  nodes = JSON.parse(JSON.stringify(example.nodes));
  edges = JSON.parse(JSON.stringify(example.edges));
  
  // Initialize node states
  nodes.forEach(node => {
    node.state = 'inactive';
    node.computedValue = null;
    node.grad = null;
  });
  
  forwardStep = 0;
  backwardStep = 0;
  isForwardComplete = false;
  isBackwardComplete = false;
  
  // Update UI
  document.getElementById('codeBlock').textContent = example.code;
  document.getElementById('inputCount').textContent = example.inputs;
  document.getElementById('outputCount').textContent = example.outputs;
  document.getElementById('forwardSweeps').textContent = example.inputs;
  document.getElementById('reverseSweeps').textContent = example.outputs;
  
  const forwardEfficient = example.inputs < example.outputs;
  const reverseEfficient = example.outputs < example.inputs;
  
  if (forwardEfficient) {
    document.getElementById('efficientMode').innerHTML = 
      `<span class="highlight">✓ Forward mode more efficient (${example.inputs} vs ${example.outputs} sweeps)</span>`;
  } else if (reverseEfficient) {
    document.getElementById('efficientMode').innerHTML = 
      `<span class="highlight">✓ Reverse mode more efficient (${example.outputs} vs ${example.inputs} sweeps)</span><br><small>PyTorch uses reverse mode (backpropagation)</small>`;
  } else {
    document.getElementById('efficientMode').textContent = 'Equal efficiency';
  }
  
  document.getElementById('statusMessage').textContent = `Loaded: ${example.name} - ${example.description}`;
  formulaSteps = [];
  document.getElementById('formulaDisplay').innerHTML = 'Run backward pass to see chain rule applications';
  
  updateButtons();
  updateJacobianInfo();
  draw();
}

// Update Jacobian information display
function updateJacobianInfo() {
  if (!currentExample) return;
  
  const example = EXAMPLES[currentExample];
  const n = example.inputs;
  const m = example.outputs;
  
  const infoText = `This graph has n=${n} inputs and m=${m} outputs. Jacobian is ${m}×${n} matrix.`;
  document.getElementById('jacobianInfo').textContent = infoText;
  
  // Create Jacobian matrix table
  const inputNodes = nodes.filter(node => node.type === 'input' || node.type === 'param');
  const outputNodes = nodes.filter(node => node.type === 'output');
  
  let tableHTML = '<table class="jacobian-table"><thead><tr><th>∂/∂</th>';
  inputNodes.forEach(node => {
    tableHTML += `<th>${node.label}</th>`;
  });
  tableHTML += '</tr></thead><tbody>';
  
  outputNodes.forEach(outNode => {
    tableHTML += `<tr><th>${outNode.label}</th>`;
    inputNodes.forEach(inNode => {
      const cellId = `jacobian-${outNode.id}-${inNode.id}`;
      tableHTML += `<td id="${cellId}" class="jacobian-cell-empty">—</td>`;
    });
    tableHTML += '</tr>';
  });
  
  tableHTML += '</tbody></table>';
  
  // Add sweep comparison
  const forwardWins = n < m;
  const reverseWins = m < n;
  
  tableHTML += '<div class="sweep-comparison">';
  tableHTML += `<div class="sweep-box ${forwardWins ? 'winner' : ''}">`;
  tableHTML += '<div class="sweep-title">Forward Mode</div>';
  tableHTML += `<div class="sweep-count">${n} sweeps</div>`;
  tableHTML += '<div style="font-size: 12px; margin-top: 8px;">One per input column</div>';
  tableHTML += '</div>';
  
  tableHTML += `<div class="sweep-box ${reverseWins ? 'winner' : ''}">`;
  tableHTML += '<div class="sweep-title">Reverse Mode (Backprop)</div>';
  tableHTML += `<div class="sweep-count">${m} sweeps</div>`;
  tableHTML += '<div style="font-size: 12px; margin-top: 8px;">One per output row</div>';
  tableHTML += '</div>';
  tableHTML += '</div>';
  
  if (reverseWins) {
    tableHTML += `<div style="background: var(--color-bg-3); padding: var(--space-12); border-radius: var(--radius-base); margin-top: var(--space-16); border: 1px solid var(--color-border);">`;
    tableHTML += `<strong>✓ Reverse mode wins!</strong> Only ${m} backward pass${m > 1 ? 'es' : ''} needed vs ${n} forward passes. `;
    tableHTML += `This is exactly how PyTorch computes gradients efficiently.`;
    tableHTML += '</div>';
  }
  
  document.getElementById('jacobianMatrix').innerHTML = tableHTML;
}

// Update Jacobian matrix with computed gradients
function updateJacobianMatrix() {
  if (!currentExample || !isBackwardComplete) return;
  
  const inputNodes = nodes.filter(node => node.type === 'input' || node.type === 'param');
  const outputNodes = nodes.filter(node => node.type === 'output');
  
  outputNodes.forEach(outNode => {
    inputNodes.forEach(inNode => {
      const cellId = `jacobian-${outNode.id}-${inNode.id}`;
      const cell = document.getElementById(cellId);
      if (cell && inNode.grad !== null && inNode.grad !== undefined) {
        cell.textContent = inNode.grad.toFixed(3);
        cell.className = 'jacobian-cell-computed';
      }
    });
  });
}

// Update formula display
function updateFormulaDisplay() {
  const formulaDiv = document.getElementById('formulaDisplay');
  if (formulaSteps.length === 0) {
    formulaDiv.innerHTML = 'Run backward pass to see chain rule applications';
    return;
  }
  
  let html = '<div style="font-weight: bold; margin-bottom: 12px;">Chain Rule Applications:</div>';
  formulaSteps.slice(-10).forEach((step, idx) => {
    const isRecent = idx >= formulaSteps.slice(-10).length - 3;
    html += `<div class="formula-step ${isRecent ? 'active' : ''}">${step}</div>`;
  });
  
  formulaDiv.innerHTML = html;
}

// Update button states
function updateButtons() {
  document.getElementById('forwardBtn').disabled = isForwardComplete;
  document.getElementById('backwardBtn').disabled = !isForwardComplete || isBackwardComplete;
  document.getElementById('stepForwardBtn').disabled = isForwardComplete;
  document.getElementById('stepBackwardBtn').disabled = !isForwardComplete || isBackwardComplete;
}

// Topological sort for forward pass order
function getForwardOrder() {
  const inDegree = {};
  const adjList = {};
  
  nodes.forEach(node => {
    inDegree[node.id] = 0;
    adjList[node.id] = [];
  });
  
  edges.forEach(edge => {
    adjList[edge.from].push(edge.to);
    inDegree[edge.to]++;
  });
  
  const queue = [];
  nodes.forEach(node => {
    if (inDegree[node.id] === 0) {
      queue.push(node.id);
    }
  });
  
  const order = [];
  while (queue.length > 0) {
    const nodeId = queue.shift();
    order.push(nodeId);
    
    adjList[nodeId].forEach(neighbor => {
      inDegree[neighbor]--;
      if (inDegree[neighbor] === 0) {
        queue.push(neighbor);
      }
    });
  }
  
  return order;
}

// Compute forward pass
function computeForward(nodeId) {
  const node = nodes.find(n => n.id === nodeId);
  if (!node) return;
  
  if (node.type === 'input' || node.type === 'param') {
    node.computedValue = node.value;
    return;
  }
  
  if (node.type === 'op') {
    const inputs = edges.filter(e => e.to === nodeId).map(e => {
      const inputNode = nodes.find(n => n.id === e.from);
      return inputNode.computedValue;
    });
    
    switch (node.op) {
      case 'add':
        node.computedValue = inputs.reduce((a, b) => a + b, 0);
        break;
      case 'multiply':
        node.computedValue = inputs.reduce((a, b) => a * b, 1);
        break;
      case 'square':
        node.computedValue = inputs[0] * inputs[0];
        break;
      case 'relu':
        node.computedValue = Math.max(0, inputs[0]);
        break;
      case 'tanh':
        node.computedValue = Math.tanh(inputs[0]);
        break;
    }
  } else if (node.type === 'var' || node.type === 'output') {
    const inputEdge = edges.find(e => e.to === nodeId);
    if (inputEdge) {
      const inputNode = nodes.find(n => n.id === inputEdge.from);
      node.computedValue = inputNode.computedValue;
    }
  }
}

// Run full forward pass
function runForward() {
  const order = getForwardOrder();
  let step = 0;
  
  const interval = setInterval(() => {
    if (step >= order.length) {
      clearInterval(interval);
      isForwardComplete = true;
      updateButtons();
      document.getElementById('statusMessage').textContent = 'Forward pass complete! Click "Run Backward Pass" to compute gradients.';
      return;
    }
    
    const nodeId = order[step];
    const node = nodes.find(n => n.id === nodeId);
    node.state = 'computing';
    draw();
    
    setTimeout(() => {
      computeForward(nodeId);
      node.state = 'computed';
      forwardStep++;
      step++;
      draw();
    }, 200);
    
  }, 400);
}

// Compute backward pass (backpropagation) - FIXED VERSION
function getBackwardOrder() {
  const order = getForwardOrder();
  return order.reverse();
}

function computeBackward(nodeId) {
  console.log(`Computing backward for node: ${nodeId}`);
  const node = nodes.find(n => n.id === nodeId);
  if (!node) return;
  
  // If this is an output node and doesn't have gradient yet, initialize it
  if (node.type === 'output' && node.grad === null) {
    node.grad = 1.0;
    console.log(`  Initialized output gradient: ${node.grad}`);
    return;
  }
  
  // If node doesn't have a gradient yet, it hasn't been reached by backprop
  if (node.grad === null || node.grad === undefined) {
    console.log(`  Node has no gradient yet, skipping`);
    return;
  }
  
  // Propagate gradient backward to all inputs of this node
  const incomingEdges = edges.filter(e => e.to === nodeId);
  console.log(`  Found ${incomingEdges.length} incoming edges`);
  
  incomingEdges.forEach(edge => {
    const inputNode = nodes.find(n => n.id === edge.from);
    if (!inputNode) return;
    
    let localGrad = 0;
    let formula = '';
    
    // Compute local gradient based on this node's operation
    if (node.type === 'op') {
      const allInputs = incomingEdges.map(e => nodes.find(n => n.id === e.from));
      
      switch (node.op) {
        case 'add':
          // ∂(x+y)/∂x = 1
          localGrad = node.grad * 1;
          formula = `∂${node.label}/∂${inputNode.label} = ${node.grad.toFixed(3)} × 1 = ${localGrad.toFixed(3)}`;
          break;
          
        case 'multiply':
          // ∂(x*y)/∂x = y
          const otherInput = allInputs.find(n => n.id !== inputNode.id);
          const otherValue = otherInput ? otherInput.computedValue : 1;
          localGrad = node.grad * otherValue;
          formula = `∂${node.label}/∂${inputNode.label} = ${node.grad.toFixed(3)} × ${otherValue.toFixed(3)} = ${localGrad.toFixed(3)}`;
          break;
          
        case 'square':
          // ∂(x²)/∂x = 2x
          localGrad = node.grad * 2 * inputNode.computedValue;
          formula = `∂${node.label}/∂${inputNode.label} = ${node.grad.toFixed(3)} × 2×${inputNode.computedValue.toFixed(3)} = ${localGrad.toFixed(3)}`;
          break;
          
        case 'relu':
          // ∂ReLU(x)/∂x = 1 if x > 0 else 0
          const reluGrad = inputNode.computedValue > 0 ? 1 : 0;
          localGrad = node.grad * reluGrad;
          formula = `∂ReLU/∂${inputNode.label} = ${node.grad.toFixed(3)} × ${reluGrad} = ${localGrad.toFixed(3)}`;
          break;
          
        case 'tanh':
          // ∂tanh(x)/∂x = 1 - tanh²(x)
          const tanhGrad = 1 - node.computedValue * node.computedValue;
          localGrad = node.grad * tanhGrad;
          formula = `∂tanh/∂${inputNode.label} = ${node.grad.toFixed(3)} × (1-tanh²) = ${localGrad.toFixed(3)}`;
          break;
      }
    } else {
      // For variable/output nodes, gradient just passes through
      localGrad = node.grad;
      formula = `∂${node.label}/∂${inputNode.label} = ${node.grad.toFixed(3)} (pass-through)`;
    }
    
    // Accumulate gradient (important for nodes with multiple paths)
    if (inputNode.grad === null || inputNode.grad === undefined) {
      inputNode.grad = 0;
    }
    inputNode.grad += localGrad;
    
    console.log(`  ${formula} -> ${inputNode.label}.grad = ${inputNode.grad.toFixed(3)}`);
    formulaSteps.push(formula);
  });
}

// Run full backward pass - FIXED VERSION
function runBackward() {
  console.log('=== Starting backward pass ===');
  formulaSteps = [];
  
  // Initialize all gradients to null
  nodes.forEach(node => {
    node.grad = null;
  });
  
  // Initialize output gradients to 1.0
  nodes.forEach(node => {
    if (node.type === 'output') {
      node.grad = 1.0;
      console.log(`Initialized ${node.id} gradient to 1.0`);
    }
  });
  
  const order = getBackwardOrder();
  console.log('Backward order:', order);
  let step = 0;
  
  if (backwardInterval) {
    clearInterval(backwardInterval);
  }
  
  backwardInterval = setInterval(() => {
    if (step >= order.length) {
      clearInterval(backwardInterval);
      backwardInterval = null;
      isBackwardComplete = true;
      updateButtons();
      updateJacobianMatrix();
      updateFormulaDisplay();
      updateBackwardStatus();
      return;
    }
    
    const nodeId = order[step];
    const node = nodes.find(n => n.id === nodeId);
    
    node.state = 'backprop';
    draw();
    
    setTimeout(() => {
      computeBackward(nodeId);
      node.state = 'gradComputed';
      backwardStep++;
      step++;
      draw();
      updateFormulaDisplay();
      updateBackwardStatus();
    }, 200);
    
  }, 400);
}

// Step forward
function stepForward() {
  const order = getForwardOrder();
  if (forwardStep >= order.length) {
    isForwardComplete = true;
    updateButtons();
    return;
  }
  
  const nodeId = order[forwardStep];
  computeForward(nodeId);
  const node = nodes.find(n => n.id === nodeId);
  node.state = 'computed';
  forwardStep++;
  
  if (forwardStep >= order.length) {
    isForwardComplete = true;
    document.getElementById('statusMessage').textContent = 'Forward pass complete!';
  }
  
  updateButtons();
  draw();
}

// Step backward - FIXED VERSION
function stepBackward() {
  if (backwardStep === 0) {
    console.log('Initializing backward pass');
    formulaSteps = [];
    nodes.forEach(node => {
      node.grad = null;
    });
    nodes.forEach(node => {
      if (node.type === 'output') {
        node.grad = 1.0;
        console.log(`Initialized ${node.id} gradient to 1.0`);
      }
    });
  }
  
  const order = getBackwardOrder();
  if (backwardStep >= order.length) {
    isBackwardComplete = true;
    updateButtons();
    return;
  }
  
  const nodeId = order[backwardStep];
  const node = nodes.find(n => n.id === nodeId);
  node.state = 'backprop';
  draw();
  
  computeBackward(nodeId);
  node.state = 'gradComputed';
  backwardStep++;
  
  if (backwardStep >= order.length) {
    isBackwardComplete = true;
    document.getElementById('statusMessage').textContent = 'Backward pass complete!';
    updateJacobianMatrix();
  }
  
  updateButtons();
  draw();
  updateFormulaDisplay();
  updateBackwardStatus();
}

// Reset
function reset() {
  if (currentExample) {
    loadExample(currentExample);
  }
}

// Draw the graph
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);
  
  // Draw edges
  edges.forEach(edge => {
    const fromNode = nodes.find(n => n.id === edge.from);
    const toNode = nodes.find(n => n.id === edge.to);
    if (!fromNode || !toNode) return;
    
    ctx.beginPath();
    ctx.moveTo(fromNode.x, fromNode.y);
    ctx.lineTo(toNode.x, toNode.y);
    ctx.strokeStyle = COLORS.edge;
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // Draw arrow
    const angle = Math.atan2(toNode.y - fromNode.y, toNode.x - fromNode.x);
    const arrowSize = 10;
    ctx.beginPath();
    ctx.moveTo(toNode.x - 40, toNode.y);
    ctx.lineTo(
      toNode.x - 40 - arrowSize * Math.cos(angle - Math.PI / 6),
      toNode.y - arrowSize * Math.sin(angle - Math.PI / 6)
    );
    ctx.moveTo(toNode.x - 40, toNode.y);
    ctx.lineTo(
      toNode.x - 40 - arrowSize * Math.cos(angle + Math.PI / 6),
      toNode.y - arrowSize * Math.sin(angle + Math.PI / 6)
    );
    ctx.stroke();
  });
  
  // Draw nodes
  nodes.forEach(node => {
    const isOp = node.type === 'op';
    const radius = isOp ? 25 : 35;
    
    // Determine color based on state
    let fillColor = COLORS.notComputed;
    switch (node.state) {
      case 'computing':
        fillColor = COLORS.computing;
        break;
      case 'computed':
        fillColor = COLORS.computedForward;
        break;
      case 'backprop':
        fillColor = COLORS.computingGradient;
        break;
      case 'gradComputed':
        fillColor = COLORS.gradientComputed;
        break;
    }
    
    // Draw shape
    ctx.beginPath();
    if (isOp) {
      ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
    } else {
      ctx.rect(node.x - radius, node.y - radius / 1.5, radius * 2, radius * 1.3);
    }
    ctx.fillStyle = fillColor;
    ctx.fill();
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // Draw label
    ctx.fillStyle = node.state === 'inactive' ? '#666' : '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(node.label, node.x, node.y);
    
    // Draw value
    if (node.computedValue !== null) {
      ctx.font = '11px sans-serif';
      ctx.fillStyle = '#000';
      ctx.fillText(`val: ${node.computedValue.toFixed(2)}`, node.x, node.y + radius + 15);
    }
    
    // Draw gradient - MADE MORE PROMINENT
    if (node.grad !== null && node.grad !== undefined) {
      ctx.font = 'bold 13px sans-serif';
      ctx.fillStyle = '#9c27b0';
      ctx.fillText(`∇=${node.grad.toFixed(3)}`, node.x, node.y + radius + 30);
    }
  });
  
  ctx.restore();
}

// Event listeners
document.querySelectorAll('.preset-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const example = btn.dataset.example;
    loadExample(example);
  });
});

document.getElementById('forwardBtn').addEventListener('click', runForward);
document.getElementById('backwardBtn').addEventListener('click', runBackward);
document.getElementById('stepForwardBtn').addEventListener('click', stepForward);
document.getElementById('stepBackwardBtn').addEventListener('click', stepBackward);
document.getElementById('resetBtn').addEventListener('click', reset);

// Pan and zoom
let isDragging = false;
let lastX = 0;
let lastY = 0;

canvas.addEventListener('mousedown', (e) => {
  isDragging = true;
  lastX = e.offsetX;
  lastY = e.offsetY;
});

canvas.addEventListener('mousemove', (e) => {
  if (isDragging) {
    offsetX += e.offsetX - lastX;
    offsetY += e.offsetY - lastY;
    lastX = e.offsetX;
    lastY = e.offsetY;
    draw();
  }
});

canvas.addEventListener('mouseup', () => {
  isDragging = false;
});

canvas.addEventListener('mouseleave', () => {
  isDragging = false;
});

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const delta = e.deltaY > 0 ? 0.9 : 1.1;
  scale *= delta;
  scale = Math.max(0.3, Math.min(2, scale));
  draw();
});

// Initialize with first example
loadExample('simple');

// Add backward pass status counter
function updateBackwardStatus() {
  if (isBackwardComplete) {
    document.getElementById('statusMessage').textContent = 
      `Backward pass complete! Computed ${backwardStep} gradients. Check Jacobian matrix below.`;
  } else if (backwardStep > 0) {
    const order = getBackwardOrder();
    document.getElementById('statusMessage').textContent = 
      `Backward pass: Step ${backwardStep} of ${order.length}`;
  }
}