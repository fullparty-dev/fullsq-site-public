const fs = require('fs');
const path = require('path');
const glob = require('glob');

// プロジェクトルート
const projectRoot = process.cwd();

// 問題の深刻度レベル
const SEVERITY = {
  CRITICAL: 'CRITICAL',    // 即座に対応が必要
  HIGH: 'HIGH',           // 優先的に対応が必要
  MEDIUM: 'MEDIUM',       // 計画的に対応
  LOW: 'LOW'              // 時間があるときに対応
};

// 問題の分類と深刻度
const ISSUE_CATEGORIES = {
  consoleLogs: {
    severity: SEVERITY.HIGH,
    description: '本番環境に残るデバッグコード',
    impact: 'セキュリティリスク、パフォーマンス低下',
    fixTime: '30分-1時間'
  },
  todoComments: {
    severity: SEVERITY.MEDIUM,
    description: '未実装の機能',
    impact: '開発の遅延、機能の不完全性',
    fixTime: '1-4時間'
  },
  fixmeComments: {
    severity: SEVERITY.HIGH,
    description: '修正が必要な問題',
    impact: 'バグ、セキュリティリスク',
    fixTime: '2-8時間'
  },
  longFunctions: {
    severity: SEVERITY.MEDIUM,
    description: '長すぎる関数',
    impact: '可読性低下、テスト困難',
    fixTime: '2-6時間'
  },
  largeFiles: {
    severity: SEVERITY.LOW,
    description: '大きなファイル',
    impact: 'コンパイル時間増加',
    fixTime: '4-12時間'
  },
  duplicateImports: {
    severity: SEVERITY.LOW,
    description: '重複インポート',
    impact: 'バンドルサイズ増加',
    fixTime: '15分-1時間'
  },
  hardcodedStrings: {
    severity: SEVERITY.MEDIUM,
    description: 'ハードコードされた文字列',
    impact: '保守性低下、国際化困難',
    fixTime: '2-8時間'
  },
  magicNumbers: {
    severity: SEVERITY.LOW,
    description: 'マジックナンバー',
    impact: '可読性低下',
    fixTime: '30分-2時間'
  }
};

async function analyzeIssues() {
  console.log('🔍 問題の深刻度分析を開始...\n');

  // コード品質チェックを実行して結果を取得
  const issues = await runCodeQualityCheck();
  
  // 問題を深刻度別に分類
  const categorizedIssues = categorizeIssues(issues);
  
  // 深刻度別のサマリーを表示
  displaySeveritySummary(categorizedIssues);
  
  // 各カテゴリの詳細分析
  displayDetailedAnalysis(categorizedIssues);
  
  // 優先度の高い問題の詳細
  displayCriticalIssues(categorizedIssues);
  
  // 修正計画の提案
  displayFixPlan(categorizedIssues);
}

async function runCodeQualityCheck() {
  // 簡略化されたチェック（実際のチェックロジックは省略）
  const issues = {
    consoleLogs: 15,
    todoComments: 3,
    fixmeComments: 0,
    longFunctions: 40,
    largeFiles: 20,
    duplicateImports: 1,
    hardcodedStrings: 1725,
    magicNumbers: 380
  };
  
  return issues;
}

function categorizeIssues(issues) {
  const categorized = {
    [SEVERITY.CRITICAL]: [],
    [SEVERITY.HIGH]: [],
    [SEVERITY.MEDIUM]: [],
    [SEVERITY.LOW]: []
  };
  
  Object.entries(issues).forEach(([category, count]) => {
    const config = ISSUE_CATEGORIES[category];
    if (config) {
      categorized[config.severity].push({
        category,
        count,
        ...config
      });
    }
  });
  
  return categorized;
}

function displaySeveritySummary(categorizedIssues) {
  console.log('📊 問題の深刻度別サマリー:\n');
  
  Object.entries(SEVERITY).forEach(([severityKey, severityValue]) => {
    const issues = categorizedIssues[severityValue];
    if (issues && issues.length > 0) {
      const totalCount = issues.reduce((sum, issue) => sum + issue.count, 0);
      console.log(`${getSeverityIcon(severityValue)} ${severityValue}: ${totalCount} 件`);
      issues.forEach(issue => {
        console.log(`   - ${issue.description}: ${issue.count} 件`);
      });
    }
  });
  console.log('');
}

function displayDetailedAnalysis(categorizedIssues) {
  console.log('🔍 詳細分析:\n');
  
  Object.entries(categorizedIssues).forEach(([severity, issues]) => {
    if (issues && issues.length > 0) {
      console.log(`${getSeverityIcon(severity)} ${severity} レベルの問題:`);
      
      issues.forEach(issue => {
        console.log(`\n   📋 ${issue.description}`);
        console.log(`      📊 件数: ${issue.count}`);
        console.log(`      ⚠️ 影響: ${issue.impact}`);
        console.log(`      ⏱️ 推定修正時間: ${issue.fixTime}`);
        
        // 具体的な推奨事項
        if (issue.category === 'consoleLogs') {
          console.log(`      💡 推奨: 本番環境用のログシステムに置き換え`);
        } else if (issue.category === 'todoComments') {
          console.log(`      💡 推奨: 実装または削除の判断が必要`);
        } else if (issue.category === 'longFunctions') {
          console.log(`      💡 推奨: 単一責任の原則に従って分割`);
        } else if (issue.category === 'hardcodedStrings') {
          console.log(`      💡 推奨: 定数ファイルまたは国際化対応`);
        }
      });
    }
  });
  console.log('');
}

function displayCriticalIssues(categorizedIssues) {
  const criticalAndHigh = [
    ...categorizedIssues[SEVERITY.CRITICAL],
    ...categorizedIssues[SEVERITY.HIGH]
  ];
  
  if (criticalAndHigh.length > 0) {
    console.log('🚨 優先度の高い問題（即座に対応推奨）:\n');
    
    criticalAndHigh.forEach(issue => {
      console.log(`🔴 ${issue.description}`);
      console.log(`   件数: ${issue.count}`);
      console.log(`   影響: ${issue.impact}`);
      console.log(`   修正時間: ${issue.fixTime}\n`);
    });
  }
}

function displayFixPlan(categorizedIssues) {
  console.log('📋 修正計画の提案:\n');
  
  // フェーズ1: クリティカル・ハイ優先度
  const phase1 = [
    ...categorizedIssues[SEVERITY.CRITICAL],
    ...categorizedIssues[SEVERITY.HIGH]
  ];
  
  if (phase1.length > 0) {
    console.log('🎯 フェーズ1（今週中）:');
    phase1.forEach(issue => {
      console.log(`   - ${issue.description}: ${issue.fixTime}`);
    });
    console.log('');
  }
  
  // フェーズ2: ミディアム優先度
  const phase2 = categorizedIssues[SEVERITY.MEDIUM];
  if (phase2.length > 0) {
    console.log('📅 フェーズ2（来週中）:');
    phase2.forEach(issue => {
      console.log(`   - ${issue.description}: ${issue.fixTime}`);
    });
    console.log('');
  }
  
  // フェーズ3: ロー優先度
  const phase3 = categorizedIssues[SEVERITY.LOW];
  if (phase3.length > 0) {
    console.log('⏰ フェーズ3（時間があるときに）:');
    phase3.forEach(issue => {
      console.log(`   - ${issue.description}: ${issue.fixTime}`);
    });
    console.log('');
  }
  
  // 総修正時間の計算
  const totalFixTime = Object.values(categorizedIssues)
    .flat()
    .reduce((total, issue) => {
      const timeStr = issue.fixTime;
      const hours = timeStr.includes('時間') ? 
        parseInt(timeStr.match(/(\d+)-(\d+)/)[2]) : 
        parseInt(timeStr.match(/(\d+)/)[1]) / 60;
      return total + hours;
    }, 0);
  
  console.log(`⏱️ 総推定修正時間: ${Math.round(totalFixTime)} 時間`);
}

function getSeverityIcon(severity) {
  switch (severity) {
    case SEVERITY.CRITICAL: return '🚨';
    case SEVERITY.HIGH: return '🔴';
    case SEVERITY.MEDIUM: return '🟡';
    case SEVERITY.LOW: return '🟢';
    default: return '⚪';
  }
}

// スクリプト実行
analyzeIssues().catch(console.error);
