package api

import (
	"context"
	"net/http"
	"time"

	"github.com/danielgtaylor/huma/v2"
	"github.com/relay/master-plane/bff/internal/telemetry"
)

// GraphOutput is a live topology snapshot.
type GraphOutput struct {
	Body telemetry.Snapshot
}

func (h *Handlers) registerGraph(api huma.API) {
	huma.Register(api, huma.Operation{
		OperationID: "getGraph",
		Method:      http.MethodGet,
		Path:        "/api/graph",
		Summary:     "Live service topology snapshot with RED metrics",
		Tags:        []string{"Graph"},
	}, func(ctx context.Context, _ *struct{}) (*GraphOutput, error) {
		if _, _, err := h.guard(ctx, "service.read"); err != nil {
			return nil, err
		}
		// Server tick advances every intervalSec (10s) so values evolve over time.
		tick := int(time.Now().Unix() / 10)
		snap := telemetry.BuildSnapshot(tick, snapshotExtra())
		return &GraphOutput{Body: snap}, nil
	})
}
