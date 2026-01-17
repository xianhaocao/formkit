const { createNode } = require('@formkit/core');
const { createValidationPlugin } = require('@formkit/validation');

// 创建一个异步验证规则
const isUnique = async function isUnique(node) {
  console.log('Running async validation for value:', node.value);
  // 模拟 API 调用延迟
  await new Promise(r => setTimeout(r, 100));
  // 如果值为 'taken'，则验证失败
  return node.value !== 'taken';
};
isUnique.ruleName = 'is_unique';
isUnique.skipEmpty = false;
isUnique.debounce = 0; // 关闭防抖以便测试

// 创建验证插件
const validationPlugin = createValidationPlugin();

// 创建节点
const node = createNode({
  props: {
    validation: [isUnique],
    value: 'available'
  },
  plugins: [validationPlugin]
});

// 测试异步验证
async function testAsyncValidation() {
  console.log('\n=== 测试 1: 验证通过 ===');
  node.input('available', false);
  console.log('Validating:', node.store.validating !== undefined);
  
  // 等待验证完成
  await new Promise(r => setTimeout(r, 150));
  
  console.log('Validating:', node.store.validating !== undefined);
  console.log('Has error:', 'rule_is_unique' in node.store);
  console.log('Failing:', node.store.failing.value);
  
  console.log('\n=== 测试 2: 验证失败 ===');
  node.input('taken', false);
  console.log('Validating:', node.store.validating !== undefined);
  
  // 等待验证完成
  await new Promise(r => setTimeout(r, 150));
  
  console.log('Validating:', node.store.validating !== undefined);
  console.log('Has error:', 'rule_is_unique' in node.store);
  console.log('Failing:', node.store.failing.value);
  console.log('Error message:', node.store.rule_is_unique?.value);
  
  console.log('\n=== 测试 3: 带防抖的验证 ===');
  const debouncedRule = async function isUnique(node) {
    console.log('  Debounced validation running for:', node.value);
    await new Promise(r => setTimeout(r, 100));
    return node.value !== 'taken';
  };
  debouncedRule.ruleName = 'is_unique';
  debouncedRule.skipEmpty = false;
  debouncedRule.debounce = 200; // 200ms 防抖
  
  const node2 = createNode({
    props: {
      validation: [debouncedRule],
      value: 'initial'
    },
    plugins: [validationPlugin]
  });
  
  // 快速输入多次
  console.log('Inputting values quickly...');
  node2.input('value1', false);
  node2.input('value2', false);
  node2.input('taken', false);
  
  // 等待防抖时间
  console.log('Waiting for debounce...');
  await new Promise(r => setTimeout(r, 300));
  
  console.log('Failing:', node2.store.failing.value);
  console.log('Has error:', 'rule_is_unique' in node2.store);
  
  console.log('\n=== 所有测试完成 ===');
}

testAsyncValidation().catch(console.error);
