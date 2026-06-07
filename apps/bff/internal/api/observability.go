package api

import (
	"context"
	"net/http"

	"github.com/danielgtaylor/huma/v2"
	"github.com/relay/master-plane/bff/internal/data"
)

// LogsOutput is the log tail.
type LogsOutput struct {
	Body []data.M
}

// TracesOutput is the recent traces list.
type TracesOutput struct {
	Body []data.M
}

func (h *Handlers) registerObservability(api huma.API) {
	huma.Register(api, huma.Operation{
		OperationID: "listLogs",
		Method:      http.MethodGet,
		Path:        "/api/observability/logs",
		Summary:     "Tail recent platform logs",
		Tags:        []string{"Observability"},
	}, func(ctx context.Context, _ *struct{}) (*LogsOutput, error) {
		if _, _, err := h.guard(ctx, "service.read"); err != nil {
			return nil, err
		}
		return &LogsOutput{Body: data.LOG_LINES}, nil
	})

	huma.Register(api, huma.Operation{
		OperationID: "listTraces",
		Method:      http.MethodGet,
		Path:        "/api/observability/traces",
		Summary:     "List recent distributed traces",
		Tags:        []string{"Observability"},
	}, func(ctx context.Context, _ *struct{}) (*TracesOutput, error) {
		if _, _, err := h.guard(ctx, "service.read"); err != nil {
			return nil, err
		}
		return &TracesOutput{Body: data.TRACES}, nil
	})
}
