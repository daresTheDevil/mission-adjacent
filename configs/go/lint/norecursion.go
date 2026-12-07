// Copyright (c) 2026 David Kay
// SPDX-License-Identifier: MIT
// https://github.com/daresTheDevil/mission-adjacent/blob/main/LICENSE

package main

// norecursion flags a function or method that calls itself: Power of 10 rule
// 1, JSF AV 119, AUTOSAR A7-5-2. Mutual recursion, and a closure that calls
// itself through a variable, need a call graph and get past it. A go statement
// starts a new stack, so it passes. A self call in a closure handed to another
// function still fires, since it can't tell a sync callback from an async one.

import (
	"go/ast"
	"go/types"

	"github.com/golangci/plugin-module-register/register"
	"golang.org/x/tools/go/analysis"
	"golang.org/x/tools/go/types/typeutil"
)

func init() {
	register.Plugin("norecursion", func(any) (register.LinterPlugin, error) { return noRecursion{}, nil })
}

type noRecursion struct{}

func (noRecursion) BuildAnalyzers() ([]*analysis.Analyzer, error) {
	return []*analysis.Analyzer{{
		Name: "norecursion",
		Doc:  "flags a function or method that calls itself",
		Run:  findRecursion,
	}}, nil
}

func (noRecursion) GetLoadMode() string { return register.LoadModeTypesInfo }

func findRecursion(pass *analysis.Pass) (any, error) {
	for _, file := range pass.Files {
		for _, decl := range file.Decls {
			fn, ok := decl.(*ast.FuncDecl)
			if !ok || fn.Body == nil {
				continue
			}
			if self, ok := pass.TypesInfo.Defs[fn.Name].(*types.Func); ok {
				reportSelfCalls(pass, fn, self)
			}
		}
	}
	return nil, nil
}

func reportSelfCalls(pass *analysis.Pass, fn *ast.FuncDecl, self *types.Func) {
	// A go statement's call, and a function literal it starts, run on the new
	// goroutine's stack. The arguments are evaluated on this one, so they count.
	newStack := map[ast.Node]bool{}
	ast.Inspect(fn.Body, func(node ast.Node) bool {
		switch node := node.(type) {
		case *ast.GoStmt:
			newStack[node.Call] = true
			if lit, ok := node.Call.Fun.(*ast.FuncLit); ok {
				newStack[lit] = true
			}
		case *ast.FuncLit:
			return !newStack[node]
		case *ast.CallExpr:
			if !newStack[node] && callsSelf(pass, node, self) {
				pass.Reportf(node.Pos(), "%s calls itself. Use a loop or an explicit stack (Power of 10 rule 1)", fn.Name.Name)
			}
		}
		return true
	})
}

// Origin, so a generic function calling its own instance counts.
func callsSelf(pass *analysis.Pass, call *ast.CallExpr, self *types.Func) bool {
	callee := typeutil.StaticCallee(pass.TypesInfo, call)
	return callee != nil && callee.Origin() == self
}
