// Package telemetry produces live RED-metric snapshots of the service topology.
// Ported from snapshot() in apps/web/src/lib/data.ts, including the seeded
// Lehmer PRNG so values are stable for a given tick.
package telemetry

import (
	"math"
	"time"

	"github.com/relay/master-plane/bff/internal/data"
)

// SnapNode is a graph node with live metrics. JSON shape matches the TS
// SnapNode interface (Service fields + status/pos/rps/err/p99/cpu/mem).
type SnapNode struct {
	data.Service
	Status string    `json:"status"`
	Pos    data.Pos  `json:"pos"`
	RPS    int       `json:"rps"`
	Err    float64   `json:"err"`
	P99    int       `json:"p99"`
	CPU    int       `json:"cpu"`
	Mem    int       `json:"mem"`
}

// SnapEdge is a graph edge with live metrics.
type SnapEdge struct {
	From   string  `json:"from"`
	To     string  `json:"to"`
	RPS    int     `json:"rps"`
	Err    float64 `json:"err"`
	P99    int     `json:"p99"`
	Status string  `json:"status"`
}

// Snapshot mirrors the TS Snapshot interface. `at` is unix-millis.
type Snapshot struct {
	Nodes       []SnapNode `json:"nodes"`
	Edges       []SnapEdge `json:"edges"`
	At          int64      `json:"at"`
	IntervalSec int        `json:"intervalSec"`
}

// rng is the Lehmer/MINSTD generator matching the TS rng().
func rng(seed int) func() float64 {
	s := seed % 2147483647
	if s <= 0 {
		s += 2147483646
	}
	return func() float64 {
		s = (s * 16807) % 2147483647
		return float64(s) / 2147483647
	}
}

func round(v float64) int { return int(math.Round(v)) }

func toFixed2(v float64) float64 { return math.Round(v*100) / 100 }

func healthOf(err, p99, baseP99 float64) string {
	if err > 8 || p99 > baseP99*4 {
		return "down"
	}
	if err > 2.5 || p99 > baseP99*2.2 {
		return "degraded"
	}
	return "up"
}

// Snapshot builds a live snapshot for the given tick. `extra` are
// runtime-registered services to append to the static topology.
func BuildSnapshot(tick int, extra []data.Service) Snapshot {
	r := rng(tick + 7)
	all := append(append([]data.Service{}, data.SERVICES...), extra...)

	baseOf := func(s data.Service) data.Baseline {
		if b, ok := data.BASE[s.ID]; ok {
			return b
		}
		return data.Baseline{RPS: 140, Err: 0.4, P99: 120}
	}

	nodes := make([]SnapNode, 0, len(all))
	byID := make(map[string]SnapNode, len(all))
	for _, s := range all {
		b := baseOf(s)
		wobble := 0.85 + r()*0.3
		err := b.Err * (0.6 + r()*0.9)
		p99 := b.P99 * (0.85 + r()*0.4)
		if s.ID == "ticketing" && (tick/6)%3 == 0 {
			err = 6 + r()*5
			p99 = b.P99 * (2 + r()*2)
		}
		pos, ok := data.POS[s.ID]
		if !ok {
			pos = data.Pos{X: 0.5, Y: 0.5}
		}
		n := SnapNode{
			Service: s,
			Status:  healthOf(err, p99, b.P99),
			Pos:     pos,
			RPS:     round(b.RPS * wobble),
			Err:     toFixed2(err),
			P99:     round(p99),
			CPU:     round(28 + r()*48),
			Mem:     round(40 + r()*40),
		}
		nodes = append(nodes, n)
		byID[s.ID] = n
	}

	edges := make([]SnapEdge, 0, len(data.EDGES))
	for _, e := range data.EDGES {
		src, oks := byID[e[0]]
		dst, okd := byID[e[1]]
		if !oks || !okd {
			continue
		}
		minRPS := src.RPS
		if dst.RPS < minRPS {
			minRPS = dst.RPS
		}
		edges = append(edges, SnapEdge{
			From:   e[0],
			To:     e[1],
			RPS:    round(float64(minRPS) * (0.18 + r()*0.35)),
			Err:    toFixed2(dst.Err * (0.7 + r()*0.6)),
			P99:    dst.P99,
			Status: dst.Status,
		})
	}

	return Snapshot{
		Nodes:       nodes,
		Edges:       edges,
		At:          time.Now().UnixMilli(),
		IntervalSec: 10,
	}
}
